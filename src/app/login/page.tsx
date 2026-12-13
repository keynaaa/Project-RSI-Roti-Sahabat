'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Eye,
  EyeOff,
  Lock,
  User,
  Mail,
  Phone,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { hanyaAngka } from '@/lib/utils';
import { useAuthStore } from '@/store/useAuthStore';
import { Button } from '@/components/ui/Button';
import { StickyErrorBanner } from '@/components/ui/StickyErrorBanner';

export default function LoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [redirectPath, setRedirectPath] = useState<string>('');
  const [sesiExpired, setSesiExpired] = useState(false);

  // Form Login (Email atau Username + Kata Sandi)
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Form Registrasi Pelanggan (Nama, No Telepon, Email, Kata Sandi)
  const [namaLengkap, setNamaLengkap] = useState('');
  const [regNoTelp, setRegNoTelp] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Form Ubah Kata Sandi via Konfirmasi Email
  const [resetEmail, setResetEmail] = useState('');
  const [resetStep, setResetStep] = useState<'request' | 'verify'>('request');
  const [resetOtp, setResetOtp] = useState('');
  const [resetPasswordBaru, setResetPasswordBaru] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetDevOtp, setResetDevOtp] = useState('');

  const [ingatSaya, setIngatSaya] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorPesan, setErrorPesan] = useState('');
  const [suksesPesan, setSuksesPesan] = useState('');
  const errorSnapshotRef = useRef<string | null>(null);

  const authFormSnapshot = JSON.stringify({
    mode,
    identifier,
    password,
    namaLengkap,
    regNoTelp,
    regEmail,
    regPassword,
    resetEmail,
    resetStep,
    resetOtp,
    resetPasswordBaru,
  });

  useEffect(() => {
    if (!errorPesan) {
      errorSnapshotRef.current = null;
      return;
    }

    if (errorPesan.includes('Email/username dan kata sandi wajib')) {
      if (identifier.trim() && password.trim()) setErrorPesan('');
      return;
    }
    if (errorPesan.includes('Nama lengkap, nomor telepon, email')) {
      if (namaLengkap.trim() && regNoTelp.trim() && regEmail.trim() && regPassword.trim()) {
        setErrorPesan('');
      }
      return;
    }
    if (errorPesan.includes('Nomor telepon wajib berupa angka')) {
      if (/^\d{8,20}$/.test(regNoTelp.trim())) setErrorPesan('');
      return;
    }
    if (errorPesan === 'Kata sandi minimal 6 karakter.') {
      if (regPassword.trim().length >= 6) setErrorPesan('');
      return;
    }
    if (errorPesan.includes('Masukkan alamat email akun')) {
      if (resetEmail.trim()) setErrorPesan('');
      return;
    }
    if (errorPesan.includes('Masukkan kode konfirmasi email')) {
      if (resetOtp.trim() && resetPasswordBaru.trim().length >= 6) setErrorPesan('');
      return;
    }

    if (errorSnapshotRef.current === null) {
      errorSnapshotRef.current = authFormSnapshot;
      return;
    }
    if (errorSnapshotRef.current !== authFormSnapshot) {
      setErrorPesan('');
    }
  }, [
    errorPesan,
    identifier,
    password,
    namaLengkap,
    regNoTelp,
    regEmail,
    regPassword,
    resetEmail,
    resetOtp,
    resetPasswordBaru,
    authFormSnapshot,
  ]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const redir = params.get('redirect');
    if (redir && redir.startsWith('/')) {
      setRedirectPath(redir);
    }
    const tab = params.get('tab');
    if (tab === 'register' || tab === 'daftar') {
      setMode('register');
    } else if (tab === 'reset') {
      setMode('reset');
    }
    if (params.get('expired') === '1') {
      setSesiExpired(true);
    }
  }, []);

  const arahkanSetelahAuth = (peranClean: 'Owner' | 'Staff' | 'Customer') => {
    if (peranClean === 'Owner' || peranClean === 'Staff') {
      if (redirectPath && redirectPath.startsWith('/admin')) {
        router.replace(redirectPath);
      } else if (redirectPath && !redirectPath.startsWith('/login')) {
        router.replace(redirectPath);
      } else {
        router.replace('/admin');
      }
      router.refresh();
      return;
    }

    if (redirectPath && !redirectPath.startsWith('/admin')) {
      router.replace(redirectPath);
    } else {
      router.replace('/katalog');
    }
    router.refresh();
  };

  const simpanSesi = (rawUser: any, token: string) => {
    const peranLower = (rawUser.peran || '').toLowerCase();
    const peranClean: 'Owner' | 'Staff' | 'Customer' =
      peranLower.includes('super') || peranLower.includes('owner')
        ? 'Owner'
        : peranLower.includes('customer') || peranLower.includes('pelanggan')
        ? 'Customer'
        : 'Staff';

    setAuth(
      {
        id: rawUser.id,
        username: rawUser.username,
        namaLengkap: rawUser.nama || rawUser.namaLengkap || rawUser.username,
        email: rawUser.email,
        noTelp: rawUser.noTelp,
        peran: peranClean,
      },
      token
    );
    arahkanSetelahAuth(peranClean);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      setErrorPesan('Email/username dan kata sandi wajib diisi.');
      return;
    }

    setLoading(true);
    setErrorPesan('');
    setSuksesPesan('');

    try {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          username: identifier.trim(),
          password: password.trim(),
        }),
      });

      if (res.status === 'success' && res.data) {
        const rawUser = res.data.user || res.data.pengguna;
        if (!rawUser) {
          setErrorPesan('Format data sesi pengguna tidak valid dari server.');
          return;
        }
        simpanSesi(rawUser, res.data.token);
      } else {
        setErrorPesan(res.pesan || 'Email/username atau kata sandi salah.');
      }
    } catch (err: any) {
      if (err.message?.includes('Failed to fetch') || err.message?.includes('NetworkError') || err.status === 500) {
        setErrorPesan(
          'Tidak dapat terhubung ke server backend (port 3000). Pastikan backend sudah dijalankan dengan "npm run dev" di folder utama.'
        );
      } else {
        setErrorPesan(err.message || 'Email/username atau kata sandi salah.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaLengkap.trim() || !regNoTelp.trim() || !regEmail.trim() || !regPassword.trim()) {
      setErrorPesan('Nama lengkap, nomor telepon, email, dan kata sandi wajib diisi.');
      return;
    }
    if (!/^\d{8,20}$/.test(regNoTelp.trim())) {
      setErrorPesan('Nomor telepon wajib berupa angka (8–20 digit).');
      return;
    }
    if (regPassword.trim().length < 6) {
      setErrorPesan('Kata sandi minimal 6 karakter.');
      return;
    }

    setLoading(true);
    setErrorPesan('');
    setSuksesPesan('');

    try {
      const res = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          namaLengkap: namaLengkap.trim(),
          noTelp: regNoTelp.trim(),
          email: regEmail.trim(),
          password: regPassword.trim(),
        }),
      });

      if (res.status === 'success' && res.data) {
        const rawUser = res.data.user || res.data.pengguna;
        simpanSesi({ ...rawUser, peran: 'Customer' }, res.data.token);
      } else {
        setErrorPesan(res.pesan || 'Registrasi gagal.');
      }
    } catch (err: any) {
      setErrorPesan(err.message || 'Gagal mendaftar akun baru.');
    } finally {
      setLoading(false);
    }
  };

  const handleKirimKodeReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) {
      setErrorPesan('Masukkan alamat email akun Anda.');
      return;
    }

    setLoading(true);
    setErrorPesan('');
    setSuksesPesan('');
    setResetDevOtp('');

    try {
      const res = await apiRequest('/api/auth/konfirmasi-password', {
        method: 'POST',
        body: JSON.stringify({ email: resetEmail.trim() }),
      });

      if (res.status === 'success') {
        setResetStep('verify');
        setSuksesPesan(res.pesan || 'Kode konfirmasi telah dikirim ke email Anda.');
        if (res.data?.previewOtp) {
          setResetDevOtp(res.data.previewOtp);
        }
      } else {
        setErrorPesan(res.pesan || 'Gagal mengirim kode konfirmasi.');
      }
    } catch (err: any) {
      setErrorPesan(err.message || 'Gagal mengirim kode konfirmasi ke email.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifikasiReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetOtp.trim() || resetPasswordBaru.trim().length < 6) {
      setErrorPesan('Masukkan kode konfirmasi email dan kata sandi baru minimal 6 karakter.');
      return;
    }

    setLoading(true);
    setErrorPesan('');
    setSuksesPesan('');

    try {
      const res = await apiRequest('/api/auth/ubah-password', {
        method: 'POST',
        body: JSON.stringify({
          email: resetEmail.trim(),
          kodeOtp: resetOtp.trim(),
          passwordBaru: resetPasswordBaru.trim(),
        }),
      });

      if (res.status === 'success') {
        setSuksesPesan('Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru Anda.');
        setMode('login');
        setIdentifier(resetEmail.trim());
        setPassword('');
        setResetStep('request');
        setResetOtp('');
        setResetPasswordBaru('');
        setResetDevOtp('');
      } else {
        setErrorPesan(res.pesan || 'Gagal mengubah kata sandi.');
      }
    } catch (err: any) {
      setErrorPesan(err.message || 'Kode konfirmasi salah atau kedaluwarsa.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 bg-bakery-pattern">
      {/* Kartu Putih Bersudut Membulat */}
      <div className="max-w-md w-full bg-white rounded-3xl p-8 sm:p-10 border border-tertiary-dark shadow-xl space-y-6 animate-in fade-in">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-primary text-white mx-auto flex items-center justify-center font-black text-2xl shadow-sm">
            🍞
          </div>
          <h1 className="text-2xl font-black italic text-primary">
            {mode === 'register'
              ? 'Daftar Pelanggan Baru'
              : mode === 'reset'
              ? 'Ubah Kata Sandi'
              : 'Masuk Roti Sahabat'}
          </h1>
          <p className="text-xs text-neutral-muted">
            {mode === 'register'
              ? 'Isi nama, nomor telepon, email, dan kata sandi untuk membuat akun'
              : mode === 'reset'
              ? 'Konfirmasi kepemilikan akun melalui kode yang dikirim ke email Anda'
              : 'Masuk menggunakan email dan kata sandi akun Anda'}
          </p>
        </div>

        {/* Switch Tab Masuk / Daftar */}
        {mode !== 'reset' && (
          <div className="grid grid-cols-2 p-1 rounded-full bg-tertiary border border-tertiary-dark text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorPesan('');
                setSuksesPesan('');
              }}
              className={`py-2 rounded-full transition-all ${
                mode === 'login' ? 'bg-primary text-white shadow-sm' : 'text-neutral hover:text-primary'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorPesan('');
                setSuksesPesan('');
              }}
              className={`py-2 rounded-full transition-all ${
                mode === 'register'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-neutral hover:text-primary'
              }`}
            >
              Daftar Pelanggan
            </button>
          </div>
        )}

        {suksesPesan && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{suksesPesan}</span>
          </div>
        )}

        {/* Area Pesan Galat */}
        <StickyErrorBanner message={errorPesan} onClose={() => setErrorPesan('')} />

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-neutral block mb-1">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
                <input
                  type="text"
                  placeholder="Masukkan email akun Anda..."
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-tertiary-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-neutral block mb-1">Kata Sandi</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Masukkan kata sandi..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-full bg-white border border-tertiary-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-muted hover:text-neutral"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="ingat"
                  checked={ingatSaya}
                  onChange={(e) => setIngatSaya(e.target.checked)}
                  className="w-4 h-4 text-primary rounded border-tertiary-dark focus:ring-primary"
                />
                <label htmlFor="ingat" className="text-xs text-neutral-muted">
                  Ingat saya
                </label>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMode('reset');
                  setResetStep('request');
                  setErrorPesan('');
                  setSuksesPesan('');
                }}
                className="text-xs font-bold text-primary hover:underline"
              >
                Lupa / Ubah Kata Sandi?
              </button>
            </div>

            <Button variant="primary" size="lg" className="w-full shadow-md mt-2" disabled={loading}>
              {loading ? 'Memverifikasi...' : 'Masuk'}
            </Button>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-neutral block mb-1">Nama Lengkap *</label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
                <input
                  type="text"
                  placeholder="Contoh: Siti Rahmawati"
                  value={namaLengkap}
                  onChange={(e) => setNamaLengkap(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-tertiary-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-neutral block mb-1">Nomor Telepon / WhatsApp *</label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={20}
                  placeholder="Contoh: 081234567890"
                  value={regNoTelp}
                  onChange={(e) => setRegNoTelp(hanyaAngka(e.target.value))}
                  className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-tertiary-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-neutral block mb-1">Alamat Email *</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
                <input
                  type="email"
                  placeholder="Contoh: siti@email.com"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-tertiary-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-neutral block mb-1">Kata Sandi *</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
                <input
                  type={showRegPassword ? 'text' : 'password'}
                  placeholder="Minimal 6 karakter"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-full bg-white border border-tertiary-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowRegPassword(!showRegPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-muted hover:text-neutral"
                >
                  {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button variant="primary" size="lg" className="w-full shadow-md mt-2" disabled={loading}>
              {loading ? 'Mendaftarkan...' : 'Daftar & Mulai Belanja'}
            </Button>
          </form>
        )}

        {mode === 'reset' && (
          <div className="space-y-4">
            {resetStep === 'request' ? (
              <form onSubmit={handleKirimKodeReset} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-neutral block mb-1">
                    Email Terdaftar Akun Anda *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
                    <input
                      type="email"
                      placeholder="Contoh: nama@email.com"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-tertiary-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
                    />
                  </div>
                </div>

                <Button variant="primary" size="lg" className="w-full shadow-md" disabled={loading}>
                  {loading ? 'Mengirim Kode...' : 'Kirim Kode Konfirmasi ke Email'}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleVerifikasiReset} className="space-y-4">
                {resetDevOtp && (
                  <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                    Mode Pengembangan (<code>SMTP_USER</code> / <code>SMTP_PASS</code> di <code>.env</code> belum diisi): Kode OTP Anda adalah{' '}
                    <strong className="font-mono text-sm">{resetDevOtp}</strong>
                  </div>
                )}

                <div>
                  <label className="text-xs font-bold text-neutral block mb-1">
                    Kode Konfirmasi Email (6 Digit) *
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
                    <input
                      type="text"
                      name="otp_code"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder="Masukkan 6 digit kode dari email"
                      value={resetOtp}
                      onChange={(e) => setResetOtp(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-tertiary-dark text-sm tracking-widest font-bold focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-neutral block mb-1">Kata Sandi Baru *</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
                    <input
                      type={showResetPassword ? 'text' : 'password'}
                      name="reset_new_password"
                      autoComplete="new-password"
                      placeholder="Minimal 6 karakter"
                      value={resetPasswordBaru}
                      onChange={(e) => setResetPasswordBaru(e.target.value)}
                      className="w-full pl-10 pr-10 py-2.5 rounded-full bg-white border border-tertiary-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPassword(!showResetPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-muted hover:text-neutral"
                    >
                      {showResetPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <Button variant="primary" size="lg" className="w-full shadow-md" disabled={loading}>
                  {loading ? 'Menyimpan...' : 'Konfirmasi & Ubah Kata Sandi'}
                </Button>
              </form>
            )}

            <button
              type="button"
              onClick={() => {
                setMode('login');
                setResetStep('request');
                setErrorPesan('');
                setSuksesPesan('');
              }}
              className="w-full text-center text-xs font-bold text-primary hover:underline"
            >
              Kembali ke Halaman Masuk
            </button>
          </div>
        )}

        <div className="pt-2 text-center border-t border-tertiary-dark">
          <Link
            href="/katalog"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Menu Katalog</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
