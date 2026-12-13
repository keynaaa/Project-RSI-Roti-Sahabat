'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import useSWR from 'swr';
import {
  User,
  Phone,
  Mail,
  Lock,
  Save,
  CheckCircle2,
  ShoppingBag,
  Eye,
  EyeOff,
} from 'lucide-react';
import { fetcher, apiRequest } from '@/lib/api';
import { hanyaAngka } from '@/lib/utils';
import { useAuthStore } from '@/store/useAuthStore';
import { Button } from '@/components/ui/Button';
import { StickyErrorBanner } from '@/components/ui/StickyErrorBanner';

export default function ProfilPelangganPage() {
  const router = useRouter();
  const { user, token, hasHydrated, setAuth } = useAuthStore();

  useEffect(() => {
    if (hasHydrated && !user) {
      router.replace('/login?redirect=/profil');
    }
  }, [hasHydrated, user, router]);

  const { data: profil, mutate } = useSWR<any>(user ? '/api/profil' : null, fetcher);

  const [namaLengkap, setNamaLengkap] = useState('');
  const [noTelp, setNoTelp] = useState('');
  const [email, setEmail] = useState('');

  // State Ubah Kata Sandi (Opsi 1: Verifikasi Kata Sandi Lama)
  const [passwordLama, setPasswordLama] = useState('');
  const [passwordBaru, setPasswordBaru] = useState('');
  const [konfirmasiPassword, setKonfirmasiPassword] = useState('');
  const [showLama, setShowLama] = useState(false);
  const [showBaru, setShowBaru] = useState(false);
  const [showKonfirmasi, setShowKonfirmasi] = useState(false);

  const [savingProfil, setSavingProfil] = useState(false);
  const [savingPass, setSavingPass] = useState(false);
  const [suksesPesan, setSuksesPesan] = useState('');
  const [errorPesan, setErrorPesan] = useState('');
  const errorSnapshotRef = useRef<string | null>(null);

  const formSnapshot = JSON.stringify({
    namaLengkap,
    noTelp,
    email,
    passwordLama,
    passwordBaru,
    konfirmasiPassword,
  });

  useEffect(() => {
    if (!errorPesan) {
      errorSnapshotRef.current = null;
      return;
    }

    if (errorPesan.includes('Nama lengkap, nomor telepon, dan email wajib')) {
      if (namaLengkap.trim() && noTelp.trim() && email.trim()) setErrorPesan('');
      return;
    }
    if (errorPesan.includes('Nomor telepon wajib berupa angka')) {
      if (/^\d{8,20}$/.test(noTelp.trim())) setErrorPesan('');
      return;
    }
    if (errorPesan.includes('Kata sandi lama, kata sandi baru')) {
      if (passwordLama && passwordBaru && konfirmasiPassword) setErrorPesan('');
      return;
    }
    if (errorPesan.includes('Kata sandi baru minimal 6')) {
      if (passwordBaru.length >= 6) setErrorPesan('');
      return;
    }
    if (errorPesan.includes('tidak cocok')) {
      if (passwordBaru && passwordBaru === konfirmasiPassword) setErrorPesan('');
      return;
    }

    if (errorSnapshotRef.current === null) {
      errorSnapshotRef.current = formSnapshot;
      return;
    }
    if (errorSnapshotRef.current !== formSnapshot) {
      setErrorPesan('');
    }
  }, [
    errorPesan,
    namaLengkap,
    noTelp,
    email,
    passwordLama,
    passwordBaru,
    konfirmasiPassword,
    formSnapshot,
  ]);

  useEffect(() => {
    if (profil) {
      setNamaLengkap(profil.namaLengkap || '');
      setNoTelp(hanyaAngka(profil.noTelp || ''));
      setEmail(profil.email || '');
    }
  }, [profil]);

  if (!hasHydrated || !user) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-bold text-neutral-muted">Memuat profil...</span>
      </div>
    );
  }

  const handleSimpanProfil = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorPesan('');
    setSuksesPesan('');

    if (!namaLengkap.trim() || !noTelp.trim() || !email.trim()) {
      setErrorPesan('Nama lengkap, nomor telepon, dan email wajib diisi.');
      return;
    }
    if (!/^\d{8,20}$/.test(noTelp.trim())) {
      setErrorPesan('Nomor telepon wajib berupa angka (8–20 digit).');
      return;
    }

    setSavingProfil(true);
    try {
      const res = await apiRequest('/api/profil', {
        method: 'PUT',
        body: JSON.stringify({
          namaLengkap: namaLengkap.trim(),
          noTelp: noTelp.trim(),
          email: email.trim(),
        }),
      });

      if (res.status === 'success' && res.data) {
        setAuth(
          {
            id: res.data.id,
            username: res.data.username,
            namaLengkap: res.data.namaLengkap,
            email: res.data.email,
            noTelp: res.data.noTelp,
            peran: user.peran,
          },
          token || ''
        );
        setSuksesPesan('Data profil berhasil diperbarui.');
        mutate();
      } else {
        setErrorPesan(res.pesan || 'Gagal memperbarui profil.');
      }
    } catch (err: any) {
      setErrorPesan(err.message || 'Gagal menyimpan perubahan profil.');
    } finally {
      setSavingProfil(false);
    }
  };

  const handleUbahPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorPesan('');
    setSuksesPesan('');

    if (!passwordLama || !passwordBaru || !konfirmasiPassword) {
      setErrorPesan('Kata sandi lama, kata sandi baru, dan konfirmasi kata sandi wajib diisi.');
      return;
    }
    if (passwordBaru.trim().length < 6) {
      setErrorPesan('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (passwordBaru.trim() !== konfirmasiPassword.trim()) {
      setErrorPesan('Kata sandi baru dan konfirmasi kata sandi tidak cocok.');
      return;
    }

    setSavingPass(true);
    try {
      const res = await apiRequest('/api/profil/ubah-password', {
        method: 'POST',
        body: JSON.stringify({
          passwordLama,
          passwordBaru: passwordBaru.trim(),
          konfirmasiPassword: konfirmasiPassword.trim(),
        }),
      });

      if (res.status === 'success') {
        setSuksesPesan('Kata sandi berhasil diperbarui.');
        setPasswordLama('');
        setPasswordBaru('');
        setKonfirmasiPassword('');
      } else {
        setErrorPesan(res.pesan || 'Gagal mengubah kata sandi.');
      }
    } catch (err: any) {
      setErrorPesan(err.message || 'Kata sandi lama salah atau gagal mengubah kata sandi.');
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black italic text-primary">Profil Akun</h1>
          <p className="text-xs text-neutral-muted">
            Kelola informasi data diri dan keamanan akun {user.peran} Anda.
          </p>
        </div>
        <Link href="/pesanan">
          <Button variant="outline" size="sm" className="gap-1.5">
            <ShoppingBag className="w-4 h-4" />
            <span>Lihat Pesanan Saya</span>
          </Button>
        </Link>
      </div>

      {suksesPesan && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{suksesPesan}</span>
        </div>
      )}
      <StickyErrorBanner message={errorPesan} onClose={() => setErrorPesan('')} />

      {/* Bagian 1: Data Diri */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-tertiary-dark shadow-sm space-y-5">
        <h2 className="text-lg font-black italic text-primary">Data Diri Akun</h2>
        <form onSubmit={handleSimpanProfil} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-neutral block mb-1">Nama Lengkap</label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
              <input
                type="text"
                value={namaLengkap}
                onChange={(e) => setNamaLengkap(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-tertiary-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-neutral block mb-1">Nomor Telepon / WhatsApp</label>
            <div className="relative">
              <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={20}
                value={noTelp}
                onChange={(e) => setNoTelp(hanyaAngka(e.target.value))}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-tertiary-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-neutral block mb-1">Alamat Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-tertiary-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <Button variant="primary" size="lg" className="w-full gap-2" disabled={savingProfil}>
            <Save className="w-4 h-4" />
            <span>{savingProfil ? 'Menyimpan...' : 'Simpan Perubahan Profil'}</span>
          </Button>
        </form>
      </div>

      {/* Bagian 2: Ubah Kata Sandi (Verifikasi Kata Sandi Lama) */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-tertiary-dark shadow-sm space-y-4">
        <div>
          <h2 className="text-lg font-black italic text-primary">Ubah Kata Sandi</h2>
          <p className="text-xs text-neutral-muted mt-0.5">
            Masukkan kata sandi lama Anda untuk mengganti dengan kata sandi baru.
          </p>
        </div>

        <form onSubmit={handleUbahPassword} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-neutral block mb-1">Kata Sandi Lama *</label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
              <input
                type={showLama ? 'text' : 'password'}
                name="current_password"
                autoComplete="current-password"
                placeholder="Masukkan kata sandi saat ini"
                value={passwordLama}
                onChange={(e) => setPasswordLama(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-white border border-tertiary-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                type="button"
                onClick={() => setShowLama(!showLama)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-muted hover:text-neutral"
              >
                {showLama ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-neutral block mb-1">Kata Sandi Baru *</label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
              <input
                type={showBaru ? 'text' : 'password'}
                name="new_password"
                autoComplete="new-password"
                placeholder="Minimal 6 karakter"
                value={passwordBaru}
                onChange={(e) => setPasswordBaru(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-white border border-tertiary-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                type="button"
                onClick={() => setShowBaru(!showBaru)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-muted hover:text-neutral"
              >
                {showBaru ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-neutral block mb-1">
              Konfirmasi Kata Sandi Baru *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
              <input
                type={showKonfirmasi ? 'text' : 'password'}
                name="confirm_password"
                autoComplete="new-password"
                placeholder="Ulangi kata sandi baru"
                value={konfirmasiPassword}
                onChange={(e) => setKonfirmasiPassword(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-white border border-tertiary-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                type="button"
                onClick={() => setShowKonfirmasi(!showKonfirmasi)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-muted hover:text-neutral"
              >
                {showKonfirmasi ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <Button variant="primary" size="lg" className="w-full gap-2" disabled={savingPass}>
            <Lock className="w-4 h-4" />
            <span>{savingPass ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}</span>
          </Button>
        </form>
      </div>
    </div>
  );
}
