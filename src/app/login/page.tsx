'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff, Lock, User, ArrowLeft, AlertCircle } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';
import { Button } from '@/components/ui/Button';

export default function LoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [ingatSaya, setIngatSaya] = useState(true);

  const [loading, setLoading] = useState(false);
  const [errorPesan, setErrorPesan] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setErrorPesan('Username dan password wajib diisi.');
      return;
    }

    setLoading(true);
    setErrorPesan('');

    try {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          username: username.trim(),
          password: password.trim(),
        }),
      });

      if (res.status === 'success' && res.data) {
        const rawUser = res.data.user || res.data.pengguna;
        if (!rawUser) {
          setErrorPesan('Format data sesi pengguna tidak valid dari server.');
          return;
        }
        const peranClean =
          (rawUser.peran || '').toLowerCase().includes('super') ||
            (rawUser.peran || '').toLowerCase().includes('owner')
            ? 'Owner'
            : 'Staff';

        setAuth(
          {
            id: rawUser.id,
            username: rawUser.username,
            namaLengkap: rawUser.nama || rawUser.namaLengkap || rawUser.username,
            peran: peranClean,
          },
          res.data.token
        );
        router.push('/admin');
      } else {
        setErrorPesan(res.pesan || 'Username atau password salah.');
      }
    } catch (err: any) {
      if (err.message?.includes('Failed to fetch') || err.message?.includes('NetworkError') || err.status === 500) {
        setErrorPesan(
          'Tidak dapat terhubung ke server backend (port 3000). Pastikan backend sudah dijalankan dengan "npm run dev" di folder utama.'
        );
      } else {
        setErrorPesan(err.message || 'Username atau password salah.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 bg-bakery-pattern">
      {/* Kartu Putih Bersudut Membulat sesuai PRD SCR-01 */}
      <div className="max-w-md w-full bg-white rounded-3xl p-8 sm:p-10 border border-tertiary-dark shadow-xl space-y-6 animate-in fade-in">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-primary text-white mx-auto flex items-center justify-center font-black text-2xl shadow-sm">
            ≡ƒì₧
          </div>
          <h1 className="text-2xl font-black italic text-primary">Masuk Pengelolaan</h1>
          <p className="text-xs text-neutral-muted">
            Khusus Owner dan Staff Toko Roti Sahabat
          </p>
        </div>

        {/* Area Pesan Galat */}
        {errorPesan && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorPesan}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-neutral block mb-1">Username</label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
              <input
                type="text"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-tertiary-dark text-sm focus:outline-hidden focus:ring-2 focus:ring-primary shadow-2xs"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-neutral block mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Masukkan kata sandi..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 rounded-full bg-white border border-tertiary-dark text-sm focus:outline-hidden focus:ring-2 focus:ring-primary shadow-2xs"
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

          {/* Kotak Centang Ingat Saya */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="ingat"
              checked={ingatSaya}
              onChange={(e) => setIngatSaya(e.target.checked)}
              className="w-4 h-4 text-primary rounded border-tertiary-dark focus:ring-primary"
            />
            <label htmlFor="ingat" className="text-xs text-neutral-muted">
              Ingat saya (sesi login)
            </label>
          </div>

          {/* Tombol Pil Ungu Masuk */}
          <Button variant="primary" size="lg" className="w-full shadow-md mt-2" disabled={loading}>
            {loading ? 'Memverifikasi...' : 'Masuk'}
          </Button>
        </form>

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