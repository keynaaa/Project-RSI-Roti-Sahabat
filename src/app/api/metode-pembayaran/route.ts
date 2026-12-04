import { NextResponse } from 'next/server';
import { prisma } from '@/server/db';
import { tanganiGalat } from '@/server/http/tanganiGalat';

export async function GET() {
  try {
    const daftarMetode = await prisma.metodePembayaran.findMany({
      where: { Status_Aktif: true },
      select: {
        Id_Metode: true,
        Nama_Metode: true,
        Jenis_Metode: true,
        Deskripsi: true,
      },
      orderBy: { Id_Metode: 'asc' },
    });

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
