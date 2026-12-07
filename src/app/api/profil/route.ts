import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ambilSesi } from '@/server/http/authMiddleware';
import { ambilIpKlien } from '@/server/http/requestMeta';
import { PenggunaRepository } from '@/server/repositories/PenggunaRepository';
import { AuthService } from '@/server/services/AuthService';
import { KonflikError, TidakDitemukanError } from '@/server/errors/AppError';
import { tanganiGalat } from '@/server/http/tanganiGalat';

const penggunaRepo = new PenggunaRepository();
const authService = new AuthService();

const updateProfilSchema = z.object({
  namaLengkap: z.string().min(2, 'Nama minimal 2 karakter').max(100),
  noTelp: z.string().trim().regex(/^\d{8,20}$/, 'Nomor telepon wajib berupa angka (8–20 digit)'),
  email: z.string().email('Format email tidak valid').max(100),
  passwordBaru: z.string().min(6, 'Password minimal 6 karakter').max(100).optional().or(z.literal('')),
  kodeOtp: z.string().optional().or(z.literal('')),
});

export async function GET(req: NextRequest) {
  try {
    const sesi = ambilSesi(req);
    const pengguna = await penggunaRepo.cariBerdasarkanId(sesi.id);
    if (!pengguna) {
      throw new TidakDitemukanError('ERR-USR-01', 'Akun pengguna tidak ditemukan');
    }

    return NextResponse.json({
      status: 'success',
      data: {
        id: pengguna.Id_Pengguna,
        namaLengkap: pengguna.Nama_Pengguna,
        username: pengguna.Username,
        email: pengguna.Email,
        noTelp: pengguna.No_Telp || '',
        peran: sesi.peran,
      },
    });
  } catch (error) {
    return tanganiGalat(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const sesi = ambilSesi(req);
    const body = await req.json();
    const parsed = updateProfilSchema.parse(body);

    const emailClean = parsed.email.trim().toLowerCase();
    const existingEmail = await penggunaRepo.cariBerdasarkanEmail(emailClean);
    if (existingEmail && existingEmail.Id_Pengguna !== sesi.id) {
      throw new KonflikError('ERR-AUTH-04', 'Email sudah digunakan oleh akun lain');
    }

    const penggunaSaatIni = await penggunaRepo.cariBerdasarkanId(sesi.id);
    if (!penggunaSaatIni) {
      throw new TidakDitemukanError('ERR-USR-01', 'Akun pengguna tidak ditemukan');
    }

    // Jika mengubah kata sandi, wajib konfirmasi kode OTP dari email akun masing-masing
    if (parsed.passwordBaru && parsed.passwordBaru.trim().length > 0) {
      const challengeToken = req.cookies.get('pwd_otp_token')?.value || '';
      const ip = ambilIpKlien(req);
      await authService.verifikasiDanUbahPassword(
        {
          challengeToken,
          kodeOtp: parsed.kodeOtp || '',
          email: penggunaSaatIni.Email,
          passwordBaru: parsed.passwordBaru.trim(),
          expectedUserId: sesi.id,
        },
        ip
      );
    }

    const updated = await penggunaRepo.perbaruiProfil(sesi.id, {
      nama: parsed.namaLengkap.trim(),
      noTelp: parsed.noTelp.trim(),
      email: emailClean,
    });

    const res = NextResponse.json({
      status: 'success',
      pesan: 'Profil berhasil diperbarui',
      data: {
        id: updated.Id_Pengguna,
        namaLengkap: updated.Nama_Pengguna,
        username: updated.Username,
        email: updated.Email,
        noTelp: updated.No_Telp || '',
        peran: sesi.peran,
      },
    });
    if (parsed.passwordBaru && parsed.passwordBaru.trim().length > 0) {
      res.cookies.delete('pwd_otp_token');
    }
    return res;
  } catch (error) {
    return tanganiGalat(error);
  }
}
