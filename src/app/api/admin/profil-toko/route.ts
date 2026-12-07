import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/server/db';
import { cekPeran } from '@/server/http/authMiddleware';
import { tanganiGalat } from '@/server/http/tanganiGalat';
import { AuditRepository } from '@/server/repositories/AuditRepository';

const auditRepo = new AuditRepository();

const updateProfilSchema = z.object({
  namaCabang: z.string().min(3, 'Nama cabang minimal 3 karakter').max(100),
  alamat: z.string().min(5, 'Alamat toko wajib diisi').max(255),
  noTelepon: z.string().trim().regex(/^\d{8,20}$/, 'Nomor telepon wajib berupa angka (8–20 digit)'),
  namaPenanggungJawab: z.string().min(2, 'Nama penanggung jawab wajib diisi').max(100),
});

export async function GET(req: NextRequest) {
  try {
    cekPeran(req, ['Owner', 'Staff']);

    const defaultCabangId = Number(process.env.DEFAULT_CABANG_ID) || 1;
    let cabang = await prisma.cabang.findFirst({
      where: { Id_Cabang: defaultCabangId },
    });

    if (!cabang) {
      cabang = await prisma.cabang.findFirst();
    }

    if (!cabang) {
      return NextResponse.json(
        {
          status: 'error',
          pesan: 'Data toko/cabang belum tersedia',
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      status: 'success',
      data: {
        idCabang: cabang.Id_Cabang,
        kodeCabang: cabang.Kode_Cabang,
        namaCabang: cabang.Nama_Cabang,
        alamat: cabang.Alamat,
        noTelepon: cabang.No_Telepon,
        namaPenanggungJawab: cabang.Nama_Penanggung_Jawab,
        statusCabang: cabang.Status_Cabang,
        tanggalDibuka: cabang.Tanggal_Dibuka,
      },
    });
  } catch (error) {
    return tanganiGalat(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    // Hanya Owner yang berhak mengubah informasi toko
    const sesi = cekPeran(req, ['Owner']);
    const body = await req.json();
    const parsed = updateProfilSchema.parse(body);

    const defaultCabangId = Number(process.env.DEFAULT_CABANG_ID) || 1;
    const cabangLama = await prisma.cabang.findFirst({
      where: { Id_Cabang: defaultCabangId },
    });

    if (!cabangLama) {
      return NextResponse.json(
        { status: 'error', pesan: 'Data cabang tidak ditemukan' },
        { status: 404 }
      );
    }

    const updated = await prisma.cabang.update({
      where: { Id_Cabang: cabangLama.Id_Cabang },
      data: {
        Nama_Cabang: parsed.namaCabang,
        Alamat: parsed.alamat,
        No_Telepon: parsed.noTelepon,
        Nama_Penanggung_Jawab: parsed.namaPenanggungJawab,
      },
    });

    // Catat Audit Log
    const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
    await auditRepo.catat(
      null as any,
      'STORE_PROFILE_UPDATED',
      sesi.id,
      'CABANG',
      updated.Id_Cabang,
      JSON.stringify({
        nama: cabangLama.Nama_Cabang,
        alamat: cabangLama.Alamat,
        telp: cabangLama.No_Telepon,
      }),
      JSON.stringify({
        nama: updated.Nama_Cabang,
        alamat: updated.Alamat,
        telp: updated.No_Telepon,
      }),
      `Profil toko diperbarui oleh ${sesi.nama} (${sesi.peran})`,
      ip
    );

    return NextResponse.json({
      status: 'success',
      pesan: 'Profil toko berhasil diperbarui',
      data: {
        idCabang: updated.Id_Cabang,
        kodeCabang: updated.Kode_Cabang,
        namaCabang: updated.Nama_Cabang,
        alamat: updated.Alamat,
        noTelepon: updated.No_Telepon,
        namaPenanggungJawab: updated.Nama_Penanggung_Jawab,
        statusCabang: updated.Status_Cabang,
      },
    });
  } catch (error) {
    return tanganiGalat(error);
  }
}
