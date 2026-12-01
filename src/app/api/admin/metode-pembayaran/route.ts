import { NextRequest, NextResponse } from 'next/server';
import { cekPeran } from '@/server/http/authMiddleware';
import { tanganiGalat } from '@/server/http/tanganiGalat';
import { prisma } from '@/server/db';

export async function GET(req: NextRequest) {
  try {
    cekPeran(req, ['Owner', 'Staff']);
    const daftarMetode = await prisma.metodePembayaran.findMany({
      where: { Status_Aktif: true },
      select: {
        Id_Metode: true,
        Nama_Metode: true,
        Deskripsi: true,
      },
      orderBy: { Id_Metode: 'asc' },
    });

    // Pastikan metode pembayaran unik berdasarkan Nama_Metode
    const uniqueMetode: typeof daftarMetode = [];
    const seenNames = new Set<string>();
    for (const m of daftarMetode) {
      const normalized = m.Nama_Metode.trim().toLowerCase();
      if (!seenNames.has(normalized)) {
        seenNames.add(normalized);
        uniqueMetode.push(m);
      }
    }

    return NextResponse.json({ status: 'success', data: uniqueMetode });
  } catch (error) {
    return tanganiGalat(error);
  }
}
