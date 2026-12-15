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
<<<<<<< HEAD
    const cleanBase = path.basename(file.name, ext).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 30);
    const prefix = isBuktiPembayaran ? 'bukti' : 'roti';
    const uniqueFilename = `${prefix}-${cleanBase || 'img'}-${Date.now()}${ext}`;

    // Direktori penyimpanan di backend: public/uploads
    const backendUploadDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(backendUploadDir, { recursive: true });
    const backendFilePath = path.join(backendUploadDir, uniqueFilename);
    await writeFile(backendFilePath, buffer);

    // Simpan juga ke direktori frontend/public/uploads jika ada
    try {
      const frontendUploadDir = path.join(process.cwd(), 'frontend', 'public', 'uploads');
      await mkdir(frontendUploadDir, { recursive: true });
      await writeFile(path.join(frontendUploadDir, uniqueFilename), buffer);
    } catch {
      // ignore
    }

    const fileUrl = `/uploads/${uniqueFilename}`;
=======
    const cleanBase = path.basename(file.name, ext).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20);
    const hasil = await simpanGambarUpload({
      file,
      prefix: `roti-${cleanBase || 'img'}`,
      folder: 'produk',
    });
>>>>>>> fe/migrasi-project-lama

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
