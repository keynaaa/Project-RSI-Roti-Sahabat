import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { AuthService } from '@/server/services/AuthService';
import { isSecureCookie, ambilIpKlien } from '@/server/http/requestMeta';
import { tanganiGalat } from '@/server/http/tanganiGalat';

const loginSchema = z.object({
  username: z.string().min(3).max(100),
  password: z.string().min(6),
});

const customerLoginSchema = z.object({
  noTelp: z.string().trim().regex(/^\d{8,20}$/, 'Nomor telepon wajib berupa angka (8–20 digit)'),
  email: z.string().email('Format email tidak valid').max(100),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter'),
});

const authService = new AuthService();

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json();
    const ip = ambilIpKlien(req);

    let hasilAuth: { token: string; user: any };

    if (rawBody.noTelp !== undefined || rawBody.telepon !== undefined) {
      const parsedCustomer = customerLoginSchema.parse({
        noTelp: String(rawBody.noTelp || rawBody.telepon || '').trim(),
        email: String(rawBody.email || '').trim(),
        password: String(rawBody.password || ''),
      });
      hasilAuth = await authService.loginCustomer(
        {
          noTelp: parsedCustomer.noTelp,
          email: parsedCustomer.email,
          passwordPlain: parsedCustomer.password,
        },
        ip
      );
    } else {
      const normalized = {
        username: String(rawBody.username || rawBody.email || rawBody.identifier || '').trim(),
        password: String(rawBody.password || ''),
      };
      const parsed = loginSchema.parse(normalized);
      hasilAuth = await authService.login(parsed.username, parsed.password, ip);
    }

    const { token, user } = hasilAuth;

    const res = NextResponse.json({
      status: 'success',
      pesan: 'Login berhasil',
      data: {
        token,
        user,
        pengguna: user,
      },
    });

    // Set cookie session (maksimal 24 jam)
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
