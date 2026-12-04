import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { AuthService } from '@/server/services/AuthService';
import { ambilSesi } from '@/server/http/authMiddleware';
import { ambilIpKlien } from '@/server/http/requestMeta';
import { tanganiGalat } from '@/server/http/tanganiGalat';

const ubahPasswordSchema = z.object({
  email: z.string().email('Format email tidak valid').max(100),
  kodeOtp: z.string().min(4, 'Kode konfirmasi wajib diisi').max(10),
  passwordBaru: z.string().min(6, 'Kata sandi baru minimal 6 karakter').max(100),
});

const authService = new AuthService();

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ubahPasswordSchema.parse(body);
    const challengeToken = req.cookies.get('pwd_otp_token')?.value || '';

    let expectedUserId: number | undefined;
    try {
      const sesi = ambilSesi(req);
      expectedUserId = sesi.id;
    } catch {
      expectedUserId = undefined;
    }

    const ip = ambilIpKlien(req);
    await authService.verifikasiDanUbahPassword(
      {
        challengeToken,
        kodeOtp: parsed.kodeOtp,
        email: parsed.email,
        passwordBaru: parsed.passwordBaru,
        expectedUserId,
      },
      ip
    );

    const res = NextResponse.json({
      status: 'success',
      pesan: 'Kata sandi berhasil diperbarui setelah konfirmasi email.',
    });

    res.cookies.delete('pwd_otp_token');
    return res;
  } catch (error) {
    return tanganiGalat(error);
  }
}
