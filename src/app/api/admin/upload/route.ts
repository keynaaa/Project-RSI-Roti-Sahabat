import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import { cekPeran } from '@/server/http/authMiddleware';
import { tanganiGalat } from '@/server/http/tanganiGalat';
import { simpanGambarUpload } from '@/server/storage';

export async function POST(req: NextRequest) {
  try {
    cekPeran(req, ['Owner', 'Staff']);

    const formData = await req.formData();
    const file = (formData.get('file') || formData.get('gambar') || formData.get('foto')) as File | null;
    const jenis = String(formData.get('jenis') || '').trim().toLowerCase();
    const isBuktiPembayaran = jenis === 'bukti-pembayaran';

    if (!file) {
      return NextResponse.json(
        { status: 'error', pesan: 'File gambar wajib diunggah' },
        { status: 400 }
      );
    }

    const ext = path.extname(file.name) || '.jpg';
    const cleanBase = path.basename(file.name, ext).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20);
    const prefix = isBuktiPembayaran ? 'bukti' : 'roti';
    const hasil = await simpanGambarUpload({
      file,
      prefix: `${prefix}-${cleanBase || 'img'}`,
      folder: isBuktiPembayaran ? 'bukti-bayar' : 'produk',
    });

    return NextResponse.json({
      status: 'success',
      pesan: isBuktiPembayaran ? 'Bukti pembayaran berhasil diunggah' : 'Foto produk berhasil diunggah',
      data: {
        url: hasil.url,
        filename: hasil.filename,
        size: hasil.size,
        storage: hasil.storage,
      },
    });
  } catch (error) {
    return tanganiGalat(error);
  }
}
