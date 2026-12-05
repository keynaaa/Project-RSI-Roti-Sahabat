import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/db';
import { cekPeran } from '@/server/http/authMiddleware';
import { tanganiGalat } from '@/server/http/tanganiGalat';

const LAYANAN_PENGIRIMAN_STANDAR = [
  {
    nama: 'Kurir Internal',
    jenis: 'Internal',
    perusahaan: 'Roti Sahabat',
    telp: '081200000003',
  },
  {
    nama: 'JNE',
    jenis: 'Ekspedisi',
    perusahaan: 'JNE Express',
    telp: '02129278888',
  },
  {
    nama: 'JNT',
    jenis: 'Ekspedisi',
    perusahaan: 'J&T Express',
    telp: '02180661888',
  },
];

export async function GET(req: NextRequest) {
  try {
    cekPeran(req, ['Owner', 'Staff']);
    let list = await prisma.kurir.findMany({
      orderBy: { Id_Kurir: 'asc' },
    });

    const hasil: {
      idKurir: number;
      namaKurir: string;
      jenisKurir: string | null;
      telepon: string | null;
      perusahaan: string | null;
    }[] = [];

    for (const layanan of LAYANAN_PENGIRIMAN_STANDAR) {
      let cocok = list.find((k) => {
        const namaLower = k.Nama_Kurir.trim().toLowerCase();
        const targetLower = layanan.nama.toLowerCase();
        if (targetLower === 'jne') return namaLower === 'jne' || namaLower.startsWith('jne ');
        if (targetLower === 'jnt') return namaLower === 'jnt' || namaLower === 'j&t' || namaLower.startsWith('jnt ') || namaLower.startsWith('j&t ');
        return namaLower === targetLower;
      });

      if (!cocok) {
        cocok = await prisma.kurir.create({
          data: {
            Nama_Kurir: layanan.nama,
            Jenis_Kurir: layanan.jenis,
            No_Telp: layanan.telp,
            Nama_Perusahaan: layanan.perusahaan,
            Status_Kurir: 'Aktif',
          },
        });
        list = [...list, cocok];
      } else if (cocok.Nama_Kurir !== layanan.nama) {
        cocok = await prisma.kurir.update({
          where: { Id_Kurir: cocok.Id_Kurir },
          data: { Nama_Kurir: layanan.nama },
        });
      }

      hasil.push({
        idKurir: cocok.Id_Kurir,
        namaKurir: layanan.nama,
        jenisKurir: cocok.Jenis_Kurir,
        telepon: cocok.No_Telp,
        perusahaan: cocok.Nama_Perusahaan,
      });
    }

    return NextResponse.json({
      status: 'success',
      data: hasil,
    });
  } catch (error) {
    return tanganiGalat(error);
  }
}
