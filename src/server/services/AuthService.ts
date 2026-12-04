import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { PenggunaRepository } from '../repositories/PenggunaRepository';
import { AuditRepository } from '../repositories/AuditRepository';
import { EmailService } from './EmailService';
import { AutentikasiError, KonflikError, ValidasiError, TidakDitemukanError } from '../errors/AppError';
import { Pengguna, PenggunaDto } from '../domain/Pengguna';

const JWT_SECRET = process.env.AUTH_SECRET || 'rotisahabat_super_secret_jwt_key_2026_kebumen';
const DURASI_SESI_MS = 24 * 60 * 60 * 1000;

export function tanggalHariWib(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export interface SesiPengguna {
  id: number;
  nama: string;
  username: string;
  email: string;
  peran: string;
  loginDate: string;
  loginAt: number;
}

function normalisasiPeran(peranRaw: string): 'Owner' | 'Staff' | 'Customer' {
  const lower = (peranRaw || '').toLowerCase();
  if (lower.includes('super') || lower.includes('owner')) return 'Owner';
  if (lower.includes('customer') || lower.includes('pelanggan')) return 'Customer';
  return 'Staff';
}

function normalisasiNomorTelepon(telp?: string | null): string {
  const digits = (telp || '').replace(/[^0-9]/g, '');
  if (digits.startsWith('62')) return '0' + digits.slice(2);
  return digits;
}

export class AuthService {
  constructor(
    private readonly penggunaRepo: PenggunaRepository = new PenggunaRepository(),
    private readonly auditRepo: AuditRepository = new AuditRepository(),
    private readonly emailService: EmailService = new EmailService()
  ) { }

  async login(identifier: string, passwordPlain: string, ip?: string): Promise<{ token: string; user: PenggunaDto }> {
    const cleanId = identifier.trim();
    const dataPengguna = await this.penggunaRepo.cariBerdasarkanUsernameAtauEmail(cleanId);
    if (!dataPengguna || !dataPengguna.Status_Aktif) {
      await this.auditRepo.catat(null as any, 'LOGIN_FAILED', null, 'PENGGUNA', undefined, undefined, undefined, `Login gagal: akun ${cleanId} tidak ditemukan`, ip);
      throw new AutentikasiError("ERR-AUTH-01", "Email/username atau password salah");
    }

    const peranRaw = dataPengguna.Peran[0]?.Nama_Peran || 'Staff';
    const peranUtama = normalisasiPeran(peranRaw);
    const pengguna = new Pengguna(
      dataPengguna.Id_Pengguna,
      dataPengguna.Nama_Pengguna,
      dataPengguna.Username,
      dataPengguna.Email,
      dataPengguna.Password_Hash,
      peranUtama,
      dataPengguna.No_Telp
    );

    const valid = await pengguna.verifikasiPassword(passwordPlain);
    if (!valid) {
      await this.auditRepo.catat(null as any, 'LOGIN_FAILED', dataPengguna.Id_Pengguna, 'PENGGUNA', undefined, undefined, undefined, `Login gagal: password salah untuk ${cleanId}`, ip);
      throw new AutentikasiError("ERR-AUTH-01", "Email/username atau password salah");
    }

    // Catat login berhasil
    await this.auditRepo.catat(null as any, 'LOGIN_SUCCESS', dataPengguna.Id_Pengguna, 'PENGGUNA', undefined, undefined, undefined, `Login berhasil: ${dataPengguna.Username}`, ip);

    const payload: SesiPengguna = {
      id: pengguna.id,
      nama: pengguna.nama,
      username: pengguna.username,
      email: pengguna.email,
      peran: pengguna.peran,
      loginDate: tanggalHariWib(),
      loginAt: Date.now(),
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });

    return {
      token,
      user: pengguna.toDto(),
    };
  }

  async loginCustomer(
    input: { noTelp: string; email: string; passwordPlain: string },
    ip?: string
  ): Promise<{ token: string; user: PenggunaDto }> {
    const emailClean = input.email.trim().toLowerCase();
    const telpInputNorm = normalisasiNomorTelepon(input.noTelp);

    if (!telpInputNorm || !emailClean || !input.passwordPlain) {
      throw new ValidasiError('ERR-AUTH-02', 'Nomor telepon, email, dan kata sandi wajib diisi');
    }

    const dataPengguna = await this.penggunaRepo.cariBerdasarkanEmail(emailClean);
    if (!dataPengguna || !dataPengguna.Status_Aktif) {
      await this.auditRepo.catat(
        null as any,
        'LOGIN_FAILED',
        null,
        'PENGGUNA',
        undefined,
        undefined,
        undefined,
        `Login pelanggan gagal: email ${emailClean} tidak ditemukan`,
        ip
      );
      throw new AutentikasiError('ERR-AUTH-01', 'Nomor telepon, email, atau kata sandi salah');
    }

    const telpDbNorm = normalisasiNomorTelepon(dataPengguna.No_Telp);
    if (!telpDbNorm || telpDbNorm !== telpInputNorm) {
      await this.auditRepo.catat(
        null as any,
        'LOGIN_FAILED',
        dataPengguna.Id_Pengguna,
        'PENGGUNA',
        undefined,
        undefined,
        undefined,
        `Login pelanggan gagal: nomor telepon tidak cocok untuk ${emailClean}`,
        ip
      );
      throw new AutentikasiError('ERR-AUTH-01', 'Nomor telepon, email, atau kata sandi salah');
    }

    const peranRaw = dataPengguna.Peran[0]?.Nama_Peran || 'Customer';
    const peranUtama = normalisasiPeran(peranRaw);
    const pengguna = new Pengguna(
      dataPengguna.Id_Pengguna,
      dataPengguna.Nama_Pengguna,
      dataPengguna.Username,
      dataPengguna.Email,
      dataPengguna.Password_Hash,
      peranUtama,
      dataPengguna.No_Telp
    );

    const valid = await pengguna.verifikasiPassword(input.passwordPlain);
    if (!valid) {
      await this.auditRepo.catat(
        null as any,
        'LOGIN_FAILED',
        dataPengguna.Id_Pengguna,
        'PENGGUNA',
        undefined,
        undefined,
        undefined,
        `Login pelanggan gagal: kata sandi salah untuk ${emailClean}`,
        ip
      );
      throw new AutentikasiError('ERR-AUTH-01', 'Nomor telepon, email, atau kata sandi salah');
    }

    await this.auditRepo.catat(
      null as any,
      'LOGIN_SUCCESS',
      dataPengguna.Id_Pengguna,
      'PENGGUNA',
      undefined,
      undefined,
      undefined,
      `Login berhasil (${peranUtama}): ${emailClean}`,
      ip
    );

    const payload: SesiPengguna = {
      id: pengguna.id,
      nama: pengguna.nama,
      username: pengguna.username,
      email: pengguna.email,
      peran: pengguna.peran,
      loginDate: tanggalHariWib(),
      loginAt: Date.now(),
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });

    return {
      token,
      user: pengguna.toDto(),
    };
  }

  async registerCustomer(
    input: { namaLengkap: string; noTelp: string; email: string; passwordPlain: string },
    ip?: string
  ): Promise<{ token: string; user: PenggunaDto }> {
    const emailClean = input.email.trim().toLowerCase();
    const namaClean = input.namaLengkap.trim();
    const telpClean = input.noTelp.trim();

    if (!namaClean || !telpClean || !emailClean || input.passwordPlain.length < 6) {
      throw new ValidasiError('ERR-AUTH-02', 'Lengkapi nama, nomor telepon, email valid, dan password minimal 6 karakter');
    }

    const existingEmail = await this.penggunaRepo.cariBerdasarkanEmail(emailClean);
    if (existingEmail) {
      throw new KonflikError('ERR-AUTH-04', 'Alamat email sudah terdaftar. Silakan masuk dengan akun Anda.');
    }

    // Generate username unik berbasis prefix email
    const basePrefix = emailClean.split('@')[0].replace(/[^a-z0-9_]/gi, '').slice(0, 20) || 'pelanggan';
    let candidateUsername = basePrefix;
    const existingUsername = await this.penggunaRepo.cariBerdasarkanUsername(candidateUsername);
    if (existingUsername) {
      candidateUsername = `${basePrefix}_${Date.now().toString().slice(-5)}`;
    }

    const passwordHash = await bcrypt.hash(input.passwordPlain, 10);
    const created = await this.penggunaRepo.buatPelanggan({
      nama: namaClean,
      username: candidateUsername,
      email: emailClean,
      passwordHash,
      noTelp: telpClean,
    });

    await this.auditRepo.catat(
      null as any,
      'REGISTER_CUSTOMER',
      created.Id_Pengguna,
      'PENGGUNA',
      created.Id_Pengguna,
      undefined,
      undefined,
      `Registrasi pelanggan baru: ${emailClean}`,
      ip
    );

    const pengguna = new Pengguna(
      created.Id_Pengguna,
      created.Nama_Pengguna,
      created.Username,
      created.Email,
      created.Password_Hash,
      'Customer',
      created.No_Telp
    );

    const payload: SesiPengguna = {
      id: pengguna.id,
      nama: pengguna.nama,
      username: pengguna.username,
      email: pengguna.email,
      peran: 'Customer',
      loginDate: tanggalHariWib(),
      loginAt: Date.now(),
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });

    return {
      token,
      user: pengguna.toDto(),
    };
  }

  verifikasiToken(token: string): SesiPengguna {
    let decoded: SesiPengguna;
    try {
      decoded = jwt.verify(token, JWT_SECRET) as SesiPengguna;
    } catch {
      throw new AutentikasiError("ERR-AUTH-03", "Sesi tidak valid atau telah kedaluwarsa");
    }

    const sekarang = Date.now();
    if (!decoded.loginAt || sekarang - decoded.loginAt > DURASI_SESI_MS) {
      throw new AutentikasiError(
        "ERR-AUTH-03",
        "Sesi login telah melebihi 24 jam. Silakan login kembali."
      );
    }

    if (!decoded.loginDate || decoded.loginDate !== tanggalHariWib()) {
      throw new AutentikasiError(
        "ERR-AUTH-03",
        "Hari telah berganti, silakan login kembali."
      );
    }

    return decoded;
  }

  async kirimKodeKonfirmasiPassword(
    input: { email: string; expectedUserId?: number },
    ip?: string
  ): Promise<{
    challengeToken: string;
    emailMasked: string;
    terkirimEksternal: boolean;
    previewOtp?: string;
  }> {
    const emailClean = input.email.trim().toLowerCase();
    if (!emailClean) {
      throw new ValidasiError('ERR-AUTH-02', 'Alamat email wajib diisi');
    }

    let dataPengguna;
    if (input.expectedUserId) {
      dataPengguna = await this.penggunaRepo.cariBerdasarkanId(input.expectedUserId);
      if (!dataPengguna || !dataPengguna.Status_Aktif) {
        throw new TidakDitemukanError('ERR-USR-01', 'Akun pengguna tidak ditemukan');
      }
      if (dataPengguna.Email.trim().toLowerCase() !== emailClean) {
        throw new ValidasiError(
          'ERR-AUTH-05',
          'Email konfirmasi harus sesuai dengan email akun Anda sendiri'
        );
      }
    } else {
      dataPengguna = await this.penggunaRepo.cariBerdasarkanEmail(emailClean);
      if (!dataPengguna || !dataPengguna.Status_Aktif) {
        throw new TidakDitemukanError('ERR-USR-01', 'Email tidak terdaftar pada sistem');
      }
    }

    const kodeOtp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpHash = await bcrypt.hash(kodeOtp, 8);

    const hasilEmail = await this.emailService.kirimKodeKonfirmasiPassword(
      dataPengguna.Email,
      dataPengguna.Nama_Pengguna,
      kodeOtp
    );

    const challengeToken = jwt.sign(
      {
        purpose: 'PWD_CONFIRM',
        userId: dataPengguna.Id_Pengguna,
        email: dataPengguna.Email.toLowerCase(),
        otpHash,
      },
      JWT_SECRET,
      { expiresIn: '15m' }
    );

    await this.auditRepo.catat(
      null as any,
      'PASSWORD_OTP_SENT',
      dataPengguna.Id_Pengguna,
      'PENGGUNA',
      dataPengguna.Id_Pengguna,
      undefined,
      undefined,
      `Kode konfirmasi ubah kata sandi dikirim ke ${dataPengguna.Email}`,
      ip
    );

    const [localPart, domainPart] = dataPengguna.Email.split('@');
    const maskedLocal =
      localPart.length > 2 ? localPart.slice(0, 2) + '***' : localPart[0] + '***';
    const emailMasked = `${maskedLocal}@${domainPart || ''}`;

    return {
      challengeToken,
      emailMasked,
      terkirimEksternal: hasilEmail.terkirimEksternal,
      ...(process.env.NODE_ENV !== 'production' && !hasilEmail.terkirimEksternal
        ? { previewOtp: kodeOtp }
        : {}),
    };
  }

  async verifikasiDanUbahPassword(
    input: {
      challengeToken: string;
      kodeOtp: string;
      email: string;
      passwordBaru: string;
      expectedUserId?: number;
    },
    ip?: string
  ) {
    if (!input.challengeToken) {
      throw new ValidasiError(
        'ERR-AUTH-05',
        'Minta kode konfirmasi ke email Anda terlebih dahulu sebelum mengubah kata sandi.'
      );
    }

    let payload: { purpose: string; userId: number; email: string; otpHash: string };
    try {
      payload = jwt.verify(input.challengeToken, JWT_SECRET) as any;
    } catch {
      throw new ValidasiError(
        'ERR-AUTH-05',
        'Kode konfirmasi sudah kedaluwarsa. Silakan kirim ulang kode ke email Anda.'
      );
    }

    if (payload.purpose !== 'PWD_CONFIRM') {
      throw new ValidasiError('ERR-AUTH-05', 'Token konfirmasi tidak valid.');
    }

    const emailClean = input.email.trim().toLowerCase();
    if (payload.email !== emailClean) {
      throw new ValidasiError('ERR-AUTH-05', 'Email tidak cocok dengan permintaan konfirmasi.');
    }

    if (input.expectedUserId && payload.userId !== input.expectedUserId) {
      throw new ValidasiError('ERR-AUTH-05', 'Konfirmasi email harus berasal dari akun Anda sendiri.');
    }

    const otpValid = await bcrypt.compare(input.kodeOtp.trim(), payload.otpHash);
    if (!otpValid) {
      throw new ValidasiError('ERR-AUTH-05', 'Kode konfirmasi email salah.');
    }

    if (!input.passwordBaru || input.passwordBaru.trim().length < 6) {
      throw new ValidasiError('ERR-AUTH-02', 'Kata sandi baru minimal 6 karakter.');
    }

    const passwordHash = await bcrypt.hash(input.passwordBaru.trim(), 10);
    await this.penggunaRepo.perbaruiProfil(payload.userId, { passwordHash });

    await this.auditRepo.catat(
      null as any,
      'PASSWORD_CHANGED',
      payload.userId,
      'PENGGUNA',
      payload.userId,
      undefined,
      undefined,
      `Kata sandi berhasil diubah setelah konfirmasi email (${emailClean})`,
      ip
    );

    return { sukses: true };
  }

  async ubahPasswordDenganSandiLama(
    input: { userId: number; passwordLama: string; passwordBaru: string },
    ip?: string
  ) {
    const dataPengguna = await this.penggunaRepo.cariBerdasarkanId(input.userId);
    if (!dataPengguna || !dataPengguna.Status_Aktif) {
      throw new TidakDitemukanError('ERR-USR-01', 'Akun pengguna tidak ditemukan');
    }

    const cocok = await bcrypt.compare(input.passwordLama, dataPengguna.Password_Hash);
    if (!cocok) {
      throw new AutentikasiError('ERR-AUTH-01', 'Kata sandi lama yang Anda masukkan salah');
    }

    if (!input.passwordBaru || input.passwordBaru.trim().length < 6) {
      throw new ValidasiError('ERR-AUTH-02', 'Kata sandi baru minimal 6 karakter');
    }

    if (input.passwordLama === input.passwordBaru.trim()) {
      throw new ValidasiError('ERR-AUTH-02', 'Kata sandi baru tidak boleh sama dengan kata sandi lama');
    }

    const passwordHash = await bcrypt.hash(input.passwordBaru.trim(), 10);
    await this.penggunaRepo.perbaruiProfil(dataPengguna.Id_Pengguna, { passwordHash });

    await this.auditRepo.catat(
      null as any,
      'PASSWORD_CHANGED',
      dataPengguna.Id_Pengguna,
      'PENGGUNA',
      dataPengguna.Id_Pengguna,
      undefined,
      undefined,
      `Pengguna ${dataPengguna.Username} mengubah kata sandi menggunakan verifikasi kata sandi lama`,
      ip
    );

    return { sukses: true };
  }
}
