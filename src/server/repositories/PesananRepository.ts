import { prisma } from '../db';
import { Prisma } from '@prisma/client';
import { lepaskanReservasiKedaluwarsa } from './PersediaanRepository';

export class PesananRepository {
  async hitungBaru(): Promise<number> {
    await lepaskanReservasiKedaluwarsa();
    return prisma.pesanan.count({
      where: { Status_Pesanan: 'Baru' },
    });
  }

  async ambilBerdasarkanId(id: number) {
    return prisma.pesanan.findUnique({
      where: { Id_Pesanan: id },
      include: {
        Pelanggan: true,
        Pengguna: {
          select: {
            No_Telp: true,
            Nama_Pengguna: true,
          },
        },
        DetailPesanan: {
          include: {
            VarianProduk: {
              include: { Produk: true },
            },
          },
        },
      },
    });
  }

  async daftar(status?: string) {
    const where: Prisma.PesananWhereInput = {};
    if (status && (status.toLowerCase() === 'all' || status.toLowerCase() === 'semua')) {
      // Tampilkan seluruh status pesanan tanpa filter
    } else if (status) {
      where.Status_Pesanan = status;
    } else {
      // Default: Hanya pesanan baru yang belum diproses ke kasir
      where.Status_Pesanan = 'Baru';
    }

    return prisma.pesanan.findMany({
      where,
      orderBy: { Id_Pesanan: 'desc' },
      include: {
        Pelanggan: true,
        DetailPesanan: {
          include: {
            VarianProduk: {
              include: { Produk: true },
            },
          },
        },
      },
    });
  }

  async daftarBerdasarkanPengguna(idPengguna: number) {
    return prisma.pesanan.findMany({
      where: { Id_Pengguna: idPengguna },
      orderBy: { Id_Pesanan: 'desc' },
      include: {
        Pelanggan: true,
        Pengiriman: {
          orderBy: { Id_Pengiriman: 'desc' },
          take: 1,
        },
        DetailPesanan: {
          include: {
            VarianProduk: {
              include: { Produk: true },
            },
          },
        },
      },
    });
  }

  async buat(
    tx: Prisma.TransactionClient,
    data: {
      kodePesanan: string;
      idPelanggan: number;
      idPengguna?: number | null;
      idCabang: number;
      catatan?: string | null;
      namaPenerima?: string | null;
      alamat?: string | null;
      kota?: string | null;
      biayaPengiriman?: number;
      totalPesanan: number;
      statusPesanan?: string;
      items: { idVarian: number; jumlah: number; hargaSatuan: number }[];
    }
  ) {
    return tx.pesanan.create({
      data: {
        Kode_Pesanan: data.kodePesanan,
        Id_Pelanggan: data.idPelanggan,
        Id_Pengguna: data.idPengguna ?? null,
        Id_Cabang: data.idCabang,
        Catatan_Pesanan: data.catatan,
        Nama_Penerima: data.namaPenerima,
        Alamat: data.alamat,
        Kota_Pengiriman: data.kota,
        Biaya_Pengiriman: data.biayaPengiriman || 0,
        Total_Pesanan: data.totalPesanan,
        Status_Pesanan: data.statusPesanan || 'Baru',
        DetailPesanan: {
          create: data.items.map((i) => ({
            Id_Varian: i.idVarian,
            Jumlah_Pesanan: i.jumlah,
            Harga_Satuan: i.hargaSatuan,
          })),
        },
      },
      include: {
        DetailPesanan: true,
      },
    });
  }

  async updateStatus(
    tx: Prisma.TransactionClient,
    idPesanan: number,
    status: string
  ) {
    return tx.pesanan.update({
      where: { Id_Pesanan: idPesanan },
      data: {
        Status_Pesanan: status,
        Tanggal_Diubah: new Date(),
      },
    });
  }
}
