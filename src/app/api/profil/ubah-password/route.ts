import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ambilSesi } from '@/server/http/authMiddleware';
import { ambilIpKlien } from '@/server/http/requestMeta';
import { AuthService } from '@/server/services/AuthService';
import { ValidasiError } from '@/server/errors/AppError';
import { tanganiGalat } from '@/server/http/tanganiGalat';

const ubahPasswordSchema = z.object({
  passwordLama: z.string().min(1, 'Kata sandi lama wajib diisi'),
  passwordBaru: z.string().min(6, 'Kata sandi baru minimal 6 karakter').max(100),
  konfirmasiPassword: z.string().min(6, 'Konfirmasi kata sandi minimal 6 karakter').max(100),
});

const authService = new AuthService();

export async function POST(req: NextRequest) {
  try {
    const sesi = ambilSesi(req);
    const body = await req.json();
    const parsed = ubahPasswordSchema.parse(body);

    if (parsed.passwordBaru.trim() !== parsed.konfirmasiPassword.trim()) {
      throw new ValidasiError(
        'ERR-AUTH-02',
        'Kata sandi baru dan konfirmasi kata sandi tidak cocok'
      );
    }

    const ip = ambilIpKlien(req);
    await authService.ubahPasswordDenganSandiLama(
      {
        userId: sesi.id,
        passwordLama: parsed.passwordLama,
        passwordBaru: parsed.passwordBaru,
      },
      ip
    );

    return NextResponse.json({
      status: 'success',
      pesan: 'Kata sandi berhasil diperbarui.',
    });
  } catch (error) {
    return tanganiGalat(error);
  }
}
