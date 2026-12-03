import nodemailer from 'nodemailer';

export interface EmailSendResult {
  terkirimEksternal: boolean;
  mode: 'smtp' | 'resend' | 'dev-fallback';
}

export class EmailService {
  async kirimKodeKonfirmasiPassword(
    emailTujuan: string,
    namaPenerima: string,
    kodeOtp: string
  ): Promise<EmailSendResult> {
    const subjek = 'Kode Konfirmasi Ubah Kata Sandi - Roti Sahabat Kebumen';
    const isiHtml = `
      <div style="font-family: sans-serif; max-width: 480px; margin: auto; padding: 24px; border: 1px solid #E2CEEA; border-radius: 16px;">
        <h2 style="color: #6B2868; margin-bottom: 8px;">Roti Sahabat Kebumen</h2>
        <p>Halo <strong>${namaPenerima}</strong>,</p>
        <p>Anda meminta reset kata sandi untuk akun Roti Sahabat Anda. Gunakan kode konfirmasi berikut (berlaku selama 15 menit):</p>
        <div style="background: #F1E5F5; color: #6B2868; font-size: 28px; font-weight: bold; letter-spacing: 6px; text-align: center; padding: 16px; border-radius: 12px; margin: 20px 0;">
          ${kodeOtp}
        </div>
        <p style="font-size: 12px; color: #6E5D73;">Jika Anda tidak merasa meminta perubahan kata sandi, abaikan email ini.</p>
      </div>
    `;

    // 1. Prioritas Utama: Kirim via Gmail / SMTP menggunakan Nodemailer
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    if (smtpUser && smtpPass) {
      const smtpHost = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
      const smtpPort = Number(process.env.SMTP_PORT) || 465;
      const smtpSecure = smtpPort === 465;

      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      const fromAddress = process.env.SMTP_FROM?.trim() || `Roti Sahabat Kebumen <${smtpUser}>`;

      await transporter.sendMail({
        from: fromAddress,
        to: emailTujuan,
        subject: subjek,
        html: isiHtml,
      });

      return { terkirimEksternal: true, mode: 'smtp' };
    }

    // 2. Alternatif: Resend API jika dikonfigurasi
    const resendKey = process.env.RESEND_API_KEY?.trim();
    if (resendKey) {
      const fromEmail = process.env.EMAIL_FROM || 'Roti Sahabat <onboarding@resend.dev>';
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [emailTujuan],
          subject: subjek,
          html: isiHtml,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        console.error('Gagal mengirim email via Resend:', errText);
        throw new Error('Gagal mengirim email konfirmasi ke alamat email Anda.');
      }

      return { terkirimEksternal: true, mode: 'resend' };
    }

    // 3. Fallback pengembangan lokal jika SMTP_USER & SMTP_PASS belum diisi di .env
    console.info(
      `\n[EMAIL KONFIRMASI ROTI SAHABAT] Kepada: ${emailTujuan} (${namaPenerima}) | Kode OTP Ubah Kata Sandi: ${kodeOtp}\n`
    );

    return { terkirimEksternal: false, mode: 'dev-fallback' };
  }
}
