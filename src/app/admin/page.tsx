'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import useSWR from 'swr';
import {
  ShoppingBag,
  CreditCard,
  PlusCircle,
  AlertTriangle,
  TrendingUp,
  Package,
  ArrowRight,
  LogOut,
  Clock,
} from 'lucide-react';
import { fetcher } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';
import { formatRupiah, formatTanggal } from '@/lib/utils';
import { Button } from '@/components/ui/Button';

export default function DasborPage() {
  const router = useRouter();
  const { user, hasHydrated, clearAuth } = useAuthStore();

  useEffect(() => {
    if (hasHydrated && !user) {
      router.push('/login');
    } else if (hasHydrated && user?.peran === 'Customer') {
      router.push('/');
    }
  }, [hasHydrated, user, router]);

  const { data: dasborData, isLoading } = useSWR<any>(
    user ? '/api/admin/dasbor' : null,
    fetcher,
    {
      refreshInterval: 5000,
    }
  );

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (e) { }
    clearAuth();
    router.push('/login');
  };

  if (!hasHydrated || !user) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <span className="text-xs font-bold text-neutral-muted">Memeriksa sesi login...</span>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Salam Pengguna sesuai PRD SCR-02 */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-6 sm:p-8 rounded-3xl bg-tertiary border border-tertiary-dark">
        <div className="space-y-1">
          <span className="text-xs font-bold text-neutral-muted uppercase tracking-wider">
            Dasbor Toko Roti Sahabat
          </span>
          <h1 className="text-2xl sm:text-3xl font-black italic text-primary">
            Halo, {user.namaLengkap} • <span className="underline">{user.peran}</span>
          </h1>
          <p className="text-xs text-neutral-muted">
            Sistem operasional katalog, pemesanan, kasir POS, dan pengiriman.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleLogout}
          className="text-neutral hover:text-rose-600 gap-1.5 bg-white"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar Sesi</span>
        </Button>
      </div>

      {/* 4 Kartu Ringkasan Metrik */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* 1. Pesanan Baru */}
        <div className="p-6 rounded-3xl bg-white border border-tertiary-dark shadow-sm flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-muted">
              Pesanan Baru
            </span>
            <div className="w-9 h-9 rounded-xl bg-tertiary text-primary flex items-center justify-center font-bold">
              🛒
            </div>
          </div>
          <div>
            <span className="text-4xl font-black italic text-primary">
              {isLoading ? '...' : dasborData?.pesananBaru ?? 0}
            </span>
            <span className="text-xs text-neutral-muted block mt-1">Menunggu diproses</span>
          </div>
          <Link href="/admin/pesanan">
            <Button variant="outline" size="sm" className="w-full text-xs">
              Lihat Pesanan
            </Button>
          </Link>
        </div>

        {/* 2. Transaksi Hari Ini */}
        <div className="p-6 rounded-3xl bg-white border border-tertiary-dark shadow-sm flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-muted">
              Transaksi Hari Ini
            </span>
            <div className="w-9 h-9 rounded-xl bg-tertiary text-primary flex items-center justify-center font-bold">
              💳
            </div>
          </div>
          <div>
            <span className="text-4xl font-black italic text-neutral">
              {isLoading ? '...' : dasborData?.transaksiHariIni ?? 0}
            </span>
            <span className="text-xs text-neutral-muted block mt-1">Struk tercatat di kasir</span>
          </div>
          <Link href="/admin/transaksi">
            <Button variant="ghost" size="sm" className="w-full text-xs text-primary">
              Riwayat Transaksi →
            </Button>
          </Link>
        </div>

        {/* 3. Stok Menipis */}
        <div className="p-6 rounded-3xl bg-white border border-tertiary-dark shadow-sm flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-muted">
              Stok Menipis (≤5)
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div>
            <span className="text-4xl font-black italic text-rose-600">
              {isLoading ? '...' : dasborData?.stokMenipis?.length ?? 0}
            </span>
            <span className="text-xs text-neutral-muted block mt-1">Varian produk butuh restock</span>
          </div>
          <Link href="/admin/produk">
            <Button variant="ghost" size="sm" className="w-full text-xs text-rose-600">
              Periksa Stok →
            </Button>
          </Link>
        </div>

        {/* 4. Khusus Owner: Penghasilan Hari Ini */}
        {(user.peran === 'Owner' || user.peran === 'Super Admin') && (
          <div className="p-6 rounded-3xl bg-primary text-white shadow-md flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-tertiary">
                Penghasilan Hari Ini
              </span>
              <div className="w-9 h-9 rounded-xl bg-white/20 text-white flex items-center justify-center font-bold">
                💰
              </div>
            </div>
            <div>
              <span className="text-2xl sm:text-3xl font-black italic text-white block">
                {isLoading ? '...' : formatRupiah(dasborData?.penghasilanHariIni ?? 0)}
              </span>
              <span className="text-xs text-tertiary/80 block mt-1">Penjualan lunas hari ini</span>
            </div>
            <Link href="/admin/laporan">
              <button className="w-full py-1.5 px-3 rounded-full bg-white text-primary text-xs font-bold hover:bg-tertiary transition-colors">
                Laporan Lengkap
              </button>
            </Link>
          </div>
        )}
      </div>

      {/* Pintasan Aksi Cepat Besar sesuai PRD */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-muted">
          Pintasan Operasional
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            href="/admin/kasir"
            className="p-6 rounded-3xl bg-white border border-tertiary-dark hover:border-primary hover:shadow-md transition-all flex items-center gap-4 group"
          >
            <div className="w-14 h-14 rounded-2xl bg-tertiary text-primary flex items-center justify-center group-hover:scale-110 transition-transform">
              <CreditCard className="w-7 h-7" />
            </div>
            <div>
              <h4 className="font-black italic text-lg text-primary">Buka Kasir (POS)</h4>
              <p className="text-xs text-neutral-muted">Catat transaksi langsung atau pesanan</p>
            </div>
          </Link>

          <Link
            href="/admin/produk/tambah"
            className="p-6 rounded-3xl bg-white border border-tertiary-dark hover:border-primary hover:shadow-md transition-all flex items-center gap-4 group"
          >
            <div className="w-14 h-14 rounded-2xl bg-tertiary text-primary flex items-center justify-center group-hover:scale-110 transition-transform">
              <PlusCircle className="w-7 h-7" />
            </div>
            <div>
              <h4 className="font-black italic text-lg text-primary">Tambah Produk Baru</h4>
              <p className="text-xs text-neutral-muted">Input nama, foto, harga, dan stok</p>
            </div>
          </Link>

          <Link
            href="/admin/pesanan"
            className="p-6 rounded-3xl bg-white border border-tertiary-dark hover:border-primary hover:shadow-md transition-all flex items-center gap-4 group"
          >
            <div className="w-14 h-14 rounded-2xl bg-tertiary text-primary flex items-center justify-center group-hover:scale-110 transition-transform">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <div>
              <h4 className="font-black italic text-lg text-primary">Daftar Pesanan Masuk</h4>
              <p className="text-xs text-neutral-muted">Lihat pesanan WhatsApp pelanggan</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Tabel 5 Produk Stok Menipis */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-tertiary-dark shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-600" />
            <h3 className="text-lg font-black italic text-primary">
              Perhatian: Produk dengan Stok Menipis
            </h3>
          </div>
          <Link href="/admin/produk" className="text-xs font-bold text-primary hover:underline">
            Semua Produk →
          </Link>
        </div>

        {dasborData?.stokMenipis && dasborData.stokMenipis.length > 0 ? (
          <div className="divide-y divide-tertiary-dark">
            {dasborData.stokMenipis.map((item: any) => (
              <div key={item.idVarian} className="py-3 flex items-center justify-between text-sm">
                <div>
                  <span className="font-bold text-neutral">{item.namaProduk}</span>
                  <span className="text-xs text-neutral-muted block">
                    Kategori: {item.kategori || 'Roti'}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-700 border border-rose-300">
                    Sisa: {item.stok} buah
                  </span>
                  <Link href={`/admin/produk`}>
                    <Button variant="outline" size="sm" className="text-xs py-1 px-3">
                      Tambah Stok
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-neutral-muted italic py-2">
            Tidak ada produk dengan stok menipis saat ini. Semua stok dalam kondisi aman.
          </p>
        )}
      </div>
    </div>
  );
}