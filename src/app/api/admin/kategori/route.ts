import { NextRequest, NextResponse } from 'next/server';
import { cekPeran } from '@/server/http/authMiddleware';
import { tanganiGalat } from '@/server/http/tanganiGalat';
import { prisma } from '@/server/db';

export async function GET(req: NextRequest) {
  try {
    cekPeran(req, ['Owner', 'Staff']);
    const daftarKategori = await prisma.kategori.findMany({
      where: { Status_Aktif: true },
      select: {
        Id_Kategori: true,
        Nama_Kategori: true,
        Deskripsi: true,
      },
      orderBy: { Id_Kategori: 'asc' },
    });

    // Urutan kategori persis seperti yang tertera di katalog publik
    const urutanKatalog = ['Roti', 'Bolu', 'Kue Kering', 'Bolen', 'Lainnya'];

    // Deduplikasi berdasarkan Nama_Kategori jika ada entri ganda
    const uniqueMap = new Map<string, typeof daftarKategori[0]>();
    for (const k of daftarKategori) {
      const key = k.Nama_Kategori.trim();
      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, k);
      }
    }

    const hasil = Array.from(uniqueMap.values()).sort((a, b) => {
      const idxA = urutanKatalog.indexOf(a.Nama_Kategori);
      const idxB = urutanKatalog.indexOf(b.Nama_Kategori);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.Nama_Kategori.localeCompare(b.Nama_Kategori);
    });

    return NextResponse.json({ status: 'success', data: hasil });
  } catch (error) {
    return tanganiGalat(error);
  }
}
