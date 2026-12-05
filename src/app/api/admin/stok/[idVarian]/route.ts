import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/server/db';
import { PersediaanRepository } from '@/server/repositories/PersediaanRepository';
import { AuditRepository } from '@/server/repositories/AuditRepository';
import { cekPeran } from '@/server/http/authMiddleware';
import { tanganiGalat } from '@/server/http/tanganiGalat';
import { TidakDitemukanError } from '@/server/errors/AppError';

const koreksiStokSchema = z.object({
  stokBaru: z.number().int().min(0, 'Stok tidak boleh minus'),
  keterangan: z.string().max(255).optional(),
});

const persediaanRepo = new PersediaanRepository();
const auditRepo = new AuditRepository();

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ idVarian: string }> }
) {
  try {
    const sesi = cekPeran(req, ['Owner', 'Staff']);
    const { idVarian: idVarianStr } = await params;
    const idVarian = parseInt(idVarianStr, 10);
    const body = await req.json();
    const parsed = koreksiStokSchema.parse(body);

    const defaultCabangId = Number(process.env.DEFAULT_CABANG_ID) || 1;
    const defaultGudangId = Number(process.env.DEFAULT_GUDANG_ID) || 1;

    let persediaan = await persediaanRepo.ambilBerdasarkanVarian(idVarian);
    let resolvedIdVarian = idVarian;

    if (!persediaan) {
      // Cek apakah idVarian adalah Id_Varian valid
      const varian = await prisma.varianProduk.findUnique({
        where: { Id_Varian: idVarian },
        include: { Produk: true },
      });

      if (varian) {
        // Buat record persediaan awal jika belum ada
        persediaan = await prisma.persediaan.create({
          data: {
            Id_Gudang: defaultGudangId,
            Id_Varian: idVarian,
            Jumlah_Stok: 0,
            Stok_Tersedia: 0,
            Stok_Minimum: 5,
            Stok_Maksimal: 100,
          },
          include: {
            VarianProduk: {
              include: {
                Produk: true,
              },
            },
          },
        });
      } else {
        // Cek jika yang dikirim adalah Id_Produk
        const varianByProduk = await prisma.varianProduk.findFirst({
          where: { Id_Produk: idVarian },
          include: { Produk: true },
        });

        if (varianByProduk) {
          resolvedIdVarian = varianByProduk.Id_Varian;
          persediaan = await persediaanRepo.ambilBerdasarkanVarian(resolvedIdVarian);
          if (!persediaan) {
            persediaan = await prisma.persediaan.create({
              data: {
                Id_Gudang: defaultGudangId,
                Id_Varian: resolvedIdVarian,
                Jumlah_Stok: 0,
                Stok_Tersedia: 0,
                Stok_Minimum: 5,
                Stok_Maksimal: 100,
              },
              include: {
                VarianProduk: {
                  include: {
                    Produk: true,
                  },
                },
              },
            });
          }
        } else {
          throw new TidakDitemukanError("ERR-PRD-02", "Persediaan varian atau produk tidak ditemukan");
        }
      }
    }

    const stokSebelum = Number(persediaan.Stok_Tersedia);
    const stokSesudah = parsed.stokBaru;

    await prisma.$transaction(async (tx) => {
      await persediaanRepo.koreksi(tx, resolvedIdVarian, parsed.stokBaru);

      await tx.riwayatStok.create({
        data: {
          Id_Persediaan: persediaan.Id_Persediaan,
          Id_Cabang: defaultCabangId,
          Jenis_Transaksi: 'Penyesuaian',
          Jenis_Perubahan: stokSesudah >= stokSebelum ? 'Masuk' : 'Keluar',
          Stok_Sebelum: stokSebelum,
          Stok_Sesudah: stokSesudah,
          Keterangan: parsed.keterangan ?? `Penyesuaian manual oleh ${sesi.nama}`,
        },
      });

      await auditRepo.catat(
        tx,
        'STOCK_ADJUSTED',
        sesi.id,
        'PERSEDIAAN',
        persediaan.Id_Persediaan,
        JSON.stringify({ stok: stokSebelum }),
        JSON.stringify({ stok: stokSesudah }),
        `Koreksi stok varian #${resolvedIdVarian} (${persediaan.VarianProduk?.Produk?.Nama_Produk}): ${stokSebelum} -> ${stokSesudah}`
      );
    });

    return NextResponse.json({
      status: 'success',
      pesan: 'Stok berhasil disesuaikan',
      data: {
        idVarian: resolvedIdVarian,
        stokSebelum,
        stokSesudah,
      },
    });
  } catch (error) {
    return tanganiGalat(error);
  }
}
