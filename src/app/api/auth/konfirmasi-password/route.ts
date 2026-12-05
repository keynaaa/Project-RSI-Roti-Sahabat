import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { AuthService } from '@/server/services/AuthService';
import { ambilSesi } from '@/server/http/authMiddleware';
import { isSecureCookie, ambilIpKlien } from '@/server/http/requestMeta';
import { tanganiGalat } from '@/server/http/tanganiGalat';

const requestOtpSchema = z.object({
  email: z.string().email('Format email tidak valid').max(100),
});

const authService = new AuthService();

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = requestOtpSchema.parse(body);

    // Jika user sedang login, pastikan hanya bisa mengirim konfirmasi ke email akunnya sendiri
    let expectedUserId: number | undefined;
    try {
      const sesi = ambilSesi(req);
      expectedUserId = sesi.id;
    } catch {
      // Boleh untuk alur Lupa Kata Sandi saat belum login
      expectedUserId = undefined;
    }

    const ip = ambilIpKlien(req);
    const hasil = await authService.kirimKodeKonfirmasiPassword(
      {
        email: parsed.email,
        expectedUserId,
      },
      ip
    );

    const res = NextResponse.json({
      status: 'success',
      pesan: `Kode konfirmasi telah dikirim ke email ${hasil.emailMasked}`,
      data: {
        emailMasked: hasil.emailMasked,
        terkirimEksternal: hasil.terkirimEksternal,
        ...(hasil.previewOtp ? { previewOtp: hasil.previewOtp } : {}),
      },
    });

    res.cookies.set('pwd_otp_token', hasil.challengeToken, {
      httpOnly: true,
      secure: isSecureCookie(req),
      sameSite: 'lax',
      path: '/',
      maxAge: 15 * 60,
    });

    return res;
  } catch (error) {
    return tanganiGalat(error);
  }
}
