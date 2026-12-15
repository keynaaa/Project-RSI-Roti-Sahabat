import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { prisma } from '@/server/db';
import { cekPeran } from '@/server/http/authMiddleware';
import { tanganiGalat } from '@/server/http/tanganiGalat';
import { AuditRepository } from '@/server/repositories/AuditRepository';
import {
  KonflikError,
  OtorisasiError,
  TidakDitemukanError,
  ValidasiError,
} from '@/server/errors/AppError';
import { isPembayaranTunai } from '@/lib/utils';

const auditRepo = new AuditRepository();

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const sesi = cekPeran(req, ['Owner', 'Staff', 'Customer']);
    const { id: idStr } = await params;
    const idPesanan = parseInt(idStr, 10);

    if (!Number.isInteger(idPesanan) || idPesanan <= 0) {
      throw new ValidasiError('ERR-ORD-02', 'ID pesanan tidak valid');
    }

    const pesanan = await prisma.pesanan.findUnique({
      where: { Id_Pesanan: idPesanan },
      include: {
        Penjualan: { select: { Id_Penjualan: true } },
      },
    });

    if (!pesanan) {
      throw new TidakDitemukanError('ERR-ORD-02', 'Pesanan tidak ditemukan');
    }

    if (sesi.peran.toLowerCase() === 'customer' && pesanan.Id_Pengguna !== sesi.id) {
      throw new OtorisasiError(
        'ERR-ACC-01',
        'Anda tidak memiliki izin untuk mengunggah bukti pembayaran pesanan ini'
      );
    }

    if (pesanan.Status_Pesanan === 'Kedaluwarsa' || pesanan.Status_Pesanan === 'Dibatalkan') {
      throw new KonflikError(
        'ERR-ORD-03',
        `Tidak dapat mengunggah bukti pembayaran karena pesanan berstatus ${pesanan.Status_Pesanan}`
      );
    }

    const matchMetode = pesanan.Catatan_Pesanan?.match(/Pembayaran:\s*([^|]+)/i);
    const metodePesanan = matchMetode?.[1]?.trim() || '';
    if (isPembayaranTunai(metodePesanan)) {
      throw new ValidasiError(
        'ERR-PAY-02',
        'Pembayaran tunai (cash) tidak memerlukan bukti pembayaran'
      );
    }

    const formData = await req.formData();
    const file = (formData.get('file') ||
      formData.get('bukti') ||
      formData.get('gambar') ||
      formData.get('foto')) as File | null;

    if (!file) {
      return NextResponse.json(
        { status: 'error', pesan: 'File gambar bukti pembayaran wajib dipilih' },
        { status: 400 }
      );
    }

    const mimeExt = ALLOWED_MIME_EXT[file.type];
    if (!mimeExt) {
      return NextResponse.json(
        {
          status: 'error',
          pesan: 'Format file tidak didukung. Harap unggah gambar JPG, PNG, WEBP, atau GIF.',
        },
        { status: 400 }
      );
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { status: 'error', pesan: 'Ukuran file bukti pembayaran maksimal 5 MB' },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const kodeSafe = (pesanan.Kode_Pesanan || `PSN-${idPesanan}`).replace(/[^a-zA-Z0-9_-]/g, '');
    const uniqueFilename = `bukti-${kodeSafe}-${Date.now()}${mimeExt}`;

    const backendUploadDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(backendUploadDir, { recursive: true });
    await writeFile(path.join(backendUploadDir, uniqueFilename), buffer);

    const frontendPublicDir = path.join(process.cwd(), 'frontend', 'public');
    if (existsSync(frontendPublicDir)) {
      const frontendUploadDir = path.join(frontendPublicDir, 'uploads');
      await mkdir(frontendUploadDir, { recursive: true });
      await writeFile(path.join(frontendUploadDir, uniqueFilename), buffer);
    }

    const fileUrl = `/uploads/${uniqueFilename}`;

    try {
      await prisma.$transaction(async (tx) => {
        await tx.pesanan.update({
          where: { Id_Pesanan: idPesanan },
          data: {
            Bukti_Pembayaran: fileUrl,
            Tanggal_Diubah: new Date(),
          },
        });

        if (pesanan.Penjualan.length > 0) {
          await tx.pembayaran.updateMany({
            where: {
              Id_Penjualan: { in: pesanan.Penjualan.map((p) => p.Id_Penjualan) },
            },
            data: {
              Bukti_Pembayaran: fileUrl,
            },
          });
        }

        await auditRepo.catat(
          tx,
          'PAYMENT_PROOF_UPLOADED',
          sesi.id,
          'PESANAN',
          idPesanan,
          pesanan.Bukti_Pembayaran ? JSON.stringify({ buktiSebelum: pesanan.Bukti_Pembayaran }) : undefined,
          JSON.stringify({ buktiSesudah: fileUrl }),
          `Bukti pembayaran diunggah untuk pesanan #${pesanan.Kode_Pesanan}`
        );
      });
    } catch (dbErr: any) {
      const msg = String(dbErr?.message || '');
      if (
        dbErr?.code === 'P2022' ||
        msg.includes('Bukti_Pembayaran') ||
        msg.includes('Unknown argument') ||
        msg.includes('Invalid column name')
      ) {
        return NextResponse.json(
          {
            status: 'error',
            kode: 'ERR-DB-SCHEMA',
            pesan:
              'Kolom Bukti_Pembayaran belum aktif di database/Prisma. Hentikan server dev (Ctrl+C), jalankan: npx prisma db push && npx prisma generate, lalu jalankan ulang server.',
          },
          { status: 500 }
        );
      }
      throw dbErr;
    }

    return NextResponse.json(
      {
        status: 'success',
        pesan: 'Bukti pembayaran berhasil diunggah',
        data: {
          url: fileUrl,
          buktiPembayaran: fileUrl,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return tanganiGalat(error);
  }
}
