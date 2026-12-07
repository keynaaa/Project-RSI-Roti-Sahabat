import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { AuthService } from '@/server/services/AuthService';
import { isSecureCookie, ambilIpKlien } from '@/server/http/requestMeta';
import { tanganiGalat } from '@/server/http/tanganiGalat';

const registerSchema = z.object({
  namaLengkap: z.string().min(2, 'Nama lengkap minimal 2 karakter').max(100),
  noTelp: z.string().trim().regex(/^\d{8,20}$/, 'Nomor telepon wajib berupa angka (8–20 digit)'),
  email: z.string().email('Format email tidak valid').max(100),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter').max(100),
});

const authService = new AuthService();

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json();
    const parsed = registerSchema.parse({
      namaLengkap: rawBody.namaLengkap || rawBody.nama || '',
      noTelp: rawBody.noTelp || rawBody.telepon || '',
      email: rawBody.email || '',
      password: rawBody.password || '',
    });

    const ip = ambilIpKlien(req);
    const { token, user } = await authService.registerCustomer(
      {
        namaLengkap: parsed.namaLengkap,
        noTelp: parsed.noTelp,
        email: parsed.email,
        passwordPlain: parsed.password,
      },
      ip
    );

    const res = NextResponse.json(
      {
        status: 'success',
        pesan: 'Registrasi berhasil',
        data: {
          token,
          user,
          pengguna: user,
        },
      },
      { status: 201 }
    );

    res.cookies.set('session_token', token, {
      httpOnly: true,
      secure: isSecureCookie(req),
      sameSite: 'lax',
      path: '/',
      maxAge: 24 * 60 * 60,
    });

    return res;
  } catch (error) {
    return tanganiGalat(error);
  }
}
