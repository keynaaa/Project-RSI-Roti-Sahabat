import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { cekPeran } from '@/server/http/authMiddleware';
import { tanganiGalat } from '@/server/http/tanganiGalat';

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

    // Validasi tipe file gambar
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { status: 'error', pesan: 'Format file tidak didukung. Harap unggah format JPG, PNG, atau WEBP.' },
        { status: 400 }
      );
    }

    // Maksimal 5MB
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { status: 'error', pesan: 'Ukuran file gambar maksimal 5 MB' },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Buat nama file unik dan aman
    const ext = path.extname(file.name) || '.jpg';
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

    return NextResponse.json({
      status: 'success',
      pesan: isBuktiPembayaran ? 'Bukti pembayaran berhasil diunggah' : 'Foto produk berhasil diunggah',
      data: {
        url: fileUrl,
        filename: uniqueFilename,
        size: file.size,
      },
    });
  } catch (error) {
    return tanganiGalat(error);
  }
}
