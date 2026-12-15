import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { TransaksiError, ValidasiError } from './errors/AppError';

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export interface HasilUploadGambar {
  url: string;
  filename: string;
  size: number;
  storage: 'supabase' | 'local';
}

export async function simpanGambarUpload(params: {
  file: File;
  prefix: string;
  folder: 'produk' | 'bukti-bayar';
}): Promise<HasilUploadGambar> {
  const { file, prefix, folder } = params;

  const mimeExt = ALLOWED_MIME_EXT[file.type];
  if (!mimeExt) {
    throw new ValidasiError(
      'ERR-UPL-01',
      'Format file tidak didukung. Harap unggah gambar JPG, PNG, WEBP, atau GIF.'
    );
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ValidasiError('ERR-UPL-02', 'Ukuran file gambar maksimal 5 MB.');
  }

  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'img';
  const uniqueFilename = `${safePrefix}-${Date.now()}${mimeExt}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/^["']|["']$/g, '').replace(/\/+$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim().replace(/^["']|["']$/g, '');
  const bucket = process.env.SUPABASE_STORAGE_BUCKET?.trim().replace(/^["']|["']$/g, '') || 'uploads';

  if (supabaseUrl && serviceKey) {
    if (serviceKey.startsWith('http://') || serviceKey.startsWith('https://')) {
      throw new TransaksiError(
        'Nilai SUPABASE_SERVICE_ROLE_KEY masih berisi URL project, bukan API key Supabase (eyJ... atau sb_secret_...).'
      );
    }

    const objectPath = `${folder}/${uniqueFilename}`;
    const uploadEndpoint = `${supabaseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${objectPath}`;

    // Legacy service_role JWT (eyJ...) memakai Bearer + apikey; key baru (sb_secret_...) hanya memakai header apikey.
    const uploadHeaders: Record<string, string> = {
      apikey: serviceKey,
      'Content-Type': file.type,
      'x-upsert': 'true',
    };
    if (!serviceKey.startsWith('sb_secret_')) {
      uploadHeaders.Authorization = `Bearer ${serviceKey}`;
    }

    const res = await fetch(uploadEndpoint, {
      method: 'POST',
      headers: uploadHeaders,
      body: new Uint8Array(buffer),
    });

    if (!res.ok) {
      let detail = '';
      try {
        const errJson = await res.json();
        detail = errJson?.message || errJson?.error || JSON.stringify(errJson);
      } catch {
        detail = await res.text();
      }
      throw new TransaksiError(
        `Gagal mengunggah ke Supabase Storage (${res.status}): ${detail || 'Periksa bucket dan service_role key'}`
      );
    }

    const publicUrl = `${supabaseUrl}/storage/v1/object/public/${encodeURIComponent(bucket)}/${objectPath}`;
    return {
      url: publicUrl,
      filename: uniqueFilename,
      size: file.size,
      storage: 'supabase',
    };
  }

  if (process.env.VERCEL) {
    throw new TransaksiError(
      'Konfigurasi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY belum diisi di Environment Variables Vercel.'
    );
  }

  const backendUploadDir = path.join(process.cwd(), 'public', 'uploads');
  await mkdir(backendUploadDir, { recursive: true });
  await writeFile(path.join(backendUploadDir, uniqueFilename), buffer);

  const frontendPublicDir = path.join(process.cwd(), 'frontend', 'public');
  if (existsSync(frontendPublicDir)) {
    const frontendUploadDir = path.join(frontendPublicDir, 'uploads');
    await mkdir(frontendUploadDir, { recursive: true });
    await writeFile(path.join(frontendUploadDir, uniqueFilename), buffer);
  }

  return {
    url: `/uploads/${uniqueFilename}`,
    filename: uniqueFilename,
    size: file.size,
    storage: 'local',
  };
}
