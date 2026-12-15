import { prisma } from '../db';
import { Prisma } from '@prisma/client';
import { StokTidakCukupError } from '../errors/AppError';

export const DURASI_RESERVASI_MS = 60 * 60 * 1000; // 1 jam

let inflightRelease: Promise<number> | null = null;

/**
 * Melepaskan reservasi stok untuk pesanan berstatus 'Baru' yang belum
 * dikonfirmasi admin lebih dari 1 jam, lalu menandainya 'Kedaluwarsa'.
 */
export async function lepaskanReservasiKedaluwarsa(): Promise<number> {
  if (inflightRelease) return inflightRelease;

  inflightRelease = (async () => {
    const batasWaktu = new Date(Date.now() - DURASI_RESERVASI_MS);
    const kandidat = await prisma.pesanan.findMany({
      where: {
        Status_Pesanan: 'Baru',
        Tanggal_Pesanan: { lte: batasWaktu },
        Penjualan: { none: {} },
      },
      select: { Id_Pesanan: true },
    });

    if (kandidat.length === 0) return 0;

    const repo = new PersediaanRepository();
    let dilepas = 0;

    for (const psn of kandidat) {
      await prisma.$transaction(async (tx) => {
        const claimed = await tx.pesanan.updateMany({
          where: {
            Id_Pesanan: psn.Id_Pesanan,
            Status_Pesanan: 'Baru',
            Tanggal_Pesanan: { lte: batasWaktu },
            Penjualan: { none: {} },
          },
          data: {
            Status_Pesanan: 'Kedaluwarsa',
            Tanggal_Diubah: new Date(),
          },
        });

        if (claimed.count === 0) return;

        const details = await tx.detailPesanan.findMany({
          where: { Id_Pesanan: psn.Id_Pesanan },
          orderBy: { Id_Varian: 'asc' },
        });

        for (const d of details) {
          await repo.lepasReservasi(tx, d.Id_Varian, d.Jumlah_Pesanan);
        }
        dilepas += 1;
      });
    }

    return dilepas;
  })();

  try {
    return await inflightRelease;
  } finally {
    inflightRelease = null;
  }
}

export class PersediaanRepository {
  async ambilBerdasarkanVarian(idVarian: number, tx?: Prisma.TransactionClient) {
    const client = tx || prisma;
    return client.persediaan.findFirst({
      where: { Id_Varian: idVarian },
      include: {
        VarianProduk: {
          include: {
            Produk: true,
          },
        },
      },
    });
  }

  async kurangi(
    tx: Prisma.TransactionClient,
    idVarian: number,
    qty: number
  ) {
    // Atomic PostgreSQL conditional update to prevent negative stock and race conditions (PRD 11.4 & AC-29)
    const result = await tx.$executeRaw`
      UPDATE "PERSEDIAAN"
      SET "Stok_Tersedia" = "Stok_Tersedia" - ${qty},
          "Jumlah_Stok" = "Jumlah_Stok" - ${qty},
          "Tanggal_Diubah" = NOW()
      WHERE "Id_Varian" = ${idVarian} AND "Stok_Tersedia" >= ${qty}
    `;

    if (result === 0) {
      // Find varian and current stock for detailed error
      const cur = await tx.persediaan.findFirst({
        where: { Id_Varian: idVarian },
        include: { VarianProduk: { include: { Produk: true } } },
      });
      const nama = cur?.VarianProduk?.Produk?.Nama_Produk;
      const sisa = cur ? Number(cur.Stok_Tersedia) : 0;
      throw new StokTidakCukupError(idVarian, nama, sisa);
    }
  }

  async pesanSementara(
    tx: Prisma.TransactionClient,
    idVarian: number,
    qty: number
  ) {
    const result = await tx.$executeRaw`
      UPDATE "PERSEDIAAN"
      SET "Stok_Tersedia" = "Stok_Tersedia" - ${qty},
          "Stok_Dipesan" = COALESCE("Stok_Dipesan", 0) + ${qty},
          "Tanggal_Diubah" = NOW()
      WHERE "Id_Varian" = ${idVarian} AND "Stok_Tersedia" >= ${qty}
    `;

    if (result === 0) {
      const cur = await tx.persediaan.findFirst({
        where: { Id_Varian: idVarian },
        include: { VarianProduk: { include: { Produk: true } } },
      });
      const nama = cur?.VarianProduk?.Produk?.Nama_Produk;
      const sisa = cur ? Number(cur.Stok_Tersedia) : 0;
      throw new StokTidakCukupError(idVarian, nama, sisa);
    }
  }

  async lepasReservasi(
    tx: Prisma.TransactionClient,
    idVarian: number,
    qty: number
  ) {
    await tx.$executeRaw`
      UPDATE "PERSEDIAAN"
      SET "Stok_Tersedia" = "Stok_Tersedia" + ${qty},
          "Stok_Dipesan" = CASE WHEN COALESCE("Stok_Dipesan", 0) >= ${qty} THEN COALESCE("Stok_Dipesan", 0) - ${qty} ELSE 0 END,
          "Tanggal_Diubah" = NOW()
      WHERE "Id_Varian" = ${idVarian}
    `;
  }

  async konfirmasiReservasi(
    tx: Prisma.TransactionClient,
    idVarian: number,
    qty: number
  ) {
    await tx.$executeRaw`
      UPDATE "PERSEDIAAN"
      SET "Jumlah_Stok" = CASE WHEN COALESCE("Jumlah_Stok", 0) >= ${qty} THEN COALESCE("Jumlah_Stok", 0) - ${qty} ELSE 0 END,
          "Stok_Dipesan" = CASE WHEN COALESCE("Stok_Dipesan", 0) >= ${qty} THEN COALESCE("Stok_Dipesan", 0) - ${qty} ELSE 0 END,
          "Tanggal_Diubah" = NOW()
      WHERE "Id_Varian" = ${idVarian}
    `;
  }

  async tambah(
    tx: Prisma.TransactionClient,
    idVarian: number,
    qty: number
  ) {
    await tx.$executeRaw`
      UPDATE "PERSEDIAAN"
      SET "Stok_Tersedia" = "Stok_Tersedia" + ${qty},
          "Jumlah_Stok" = "Jumlah_Stok" + ${qty},
          "Tanggal_Diubah" = NOW()
      WHERE "Id_Varian" = ${idVarian}
    `;
  }

  async koreksi(
    tx: Prisma.TransactionClient,
    idVarian: number,
    stokBaru: number
  ) {
    await tx.$executeRaw`
      UPDATE "PERSEDIAAN"
      SET "Stok_Tersedia" = ${stokBaru},
          "Jumlah_Stok" = ${stokBaru} + COALESCE("Stok_Dipesan", 0),
          "Tanggal_Diubah" = NOW()
      WHERE "Id_Varian" = ${idVarian}
    `;
  }

  async menipis() {
    const raw = await prisma.persediaan.findMany({
      where: {
        Id_Varian: { not: null },
      },
      include: {
        VarianProduk: {
          include: {
            Produk: true,
          },
        },
      },
      take: 10,
    });

    return raw
      .filter((p) => Number(p.Stok_Tersedia) <= Number(p.Stok_Minimum))
      .map((p) => ({
        idVarian: p.Id_Varian,
        idProduk: p.VarianProduk?.Id_Produk,
        namaProduk: p.VarianProduk?.Produk?.Nama_Produk ?? 'Produk',
        stokTersedia: Number(p.Stok_Tersedia),
        stokMinimum: Number(p.Stok_Minimum),
      }));
  }
}
