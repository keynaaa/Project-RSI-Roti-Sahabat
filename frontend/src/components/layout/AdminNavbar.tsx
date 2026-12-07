'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  CreditCard,
  ShoppingBag,
  Package,
  Receipt,
  Truck,
  TrendingUp,
  ShieldAlert,
  Store,
  LogOut,
  ExternalLink,
  Menu,
  X,
  ChevronDown,
  PlusCircle,
  Settings,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { Button } from '@/components/ui/Button';

export function AdminNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // State untuk masing-masing dropdown desktop
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  const { user, clearAuth } = useAuthStore();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Tutup dropdown saat klik di luar
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (e) {
      // ignore
    }
    clearAuth();
    router.replace('/login');
    router.refresh();
  };

  const isOwner = user?.peran === 'Owner' || user?.peran === 'Super Admin';

  const toggleDropdown = (name: string) => {
    setOpenDropdown(openDropdown === name ? null : name);
  };

  const closeDropdown = () => setOpenDropdown(null);

  const isActiveGroup = (paths: string[]) => {
    return paths.some((p) => pathname === p || pathname.startsWith(p + '/'));
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-tertiary-dark shadow-sm" ref={navRef}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18 sm:h-20">
          {/* Logo & Identitas Backoffice */}
          <div className="flex items-center gap-3">
            <Link href="/admin" className="flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-2xl bg-primary text-white flex items-center justify-center font-black text-xl shadow-sm group-hover:scale-105 transition-transform">
                🍞
              </div>
              <div>
                <span className="text-lg font-black italic tracking-tight text-primary leading-none block">
                  ROTI SAHABAT
                </span>
                <span className="text-[10px] font-extrabold tracking-wider text-neutral-muted uppercase block mt-0.5">
                  Backoffice Pengelolaan
                </span>
              </div>
            </Link>

            {/* Role Badge */}
            {mounted && user && (
              <span
                className={`hidden md:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                  isOwner
                    ? 'bg-purple-100 text-purple-800 border border-purple-200'
                    : 'bg-blue-100 text-blue-800 border border-blue-200'
                }`}
              >
                {user.peran}
              </span>
            )}
          </div>

          {/* Navigasi Desktop dengan Sistem Dropdown sesuai permintaan user */}
          <nav className="hidden lg:flex items-center gap-2">
            {/* 1. Dasbor Link Langsung */}
            <Link
              href="/admin"
              onClick={closeDropdown}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs sm:text-sm font-bold transition-all ${
                pathname === '/admin'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-neutral hover:bg-tertiary hover:text-primary'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dasbor</span>
            </Link>

            {/* 2. Dropdown Operasional Toko */}
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleDropdown('operasional')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs sm:text-sm font-bold transition-all ${
                  isActiveGroup(['/admin/kasir', '/admin/pesanan', '/admin/pengiriman', '/admin/transaksi'])
                    ? 'bg-primary text-white shadow-sm'
                    : openDropdown === 'operasional'
                    ? 'bg-tertiary text-primary'
                    : 'text-neutral hover:bg-tertiary hover:text-primary'
                }`}
              >
                <CreditCard className="w-4 h-4" />
                <span>Operasional</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    openDropdown === 'operasional' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openDropdown === 'operasional' && (
                <div className="absolute left-0 mt-2 w-56 bg-white rounded-3xl shadow-xl border border-tertiary-dark py-2 z-50 animate-in fade-in slide-in-from-top-2">
                  <div className="px-4 py-1.5 text-[10px] font-extrabold text-neutral-muted uppercase tracking-wider">
                    Layanan & Transaksi
                  </div>
                  <Link
                    href="/admin/kasir"
                    onClick={closeDropdown}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-neutral hover:bg-tertiary hover:text-primary transition-colors"
                  >
                    <CreditCard className="w-4 h-4 text-primary" />
                    <div>
                      <span className="block font-bold">Kasir POS</span>
                      <span className="block text-[10px] text-neutral-muted">Pencatatan kasir & cetak struk</span>
                    </div>
                  </Link>

                  <Link
                    href="/admin/pesanan"
                    onClick={closeDropdown}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-neutral hover:bg-tertiary hover:text-primary transition-colors"
                  >
                    <ShoppingBag className="w-4 h-4 text-primary" />
                    <div>
                      <span className="block font-bold">Pesanan Masuk</span>
                      <span className="block text-[10px] text-neutral-muted">Pesanan dari katalog online</span>
                    </div>
                  </Link>

                  <Link
                    href="/admin/pengiriman"
                    onClick={closeDropdown}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-neutral hover:bg-tertiary hover:text-primary transition-colors"
                  >
                    <Truck className="w-4 h-4 text-primary" />
                    <div>
                      <span className="block font-bold">Pengiriman Kurir</span>
                      <span className="block text-[10px] text-neutral-muted">Nomor resi & kurir internal</span>
                    </div>
                  </Link>

                  <Link
                    href="/admin/transaksi"
                    onClick={closeDropdown}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-neutral hover:bg-tertiary hover:text-primary transition-colors"
                  >
                    <Receipt className="w-4 h-4 text-primary" />
                    <div>
                      <span className="block font-bold">Riwayat Transaksi</span>
                      <span className="block text-[10px] text-neutral-muted">Daftar penjualan & nota</span>
                    </div>
                  </Link>
                </div>
              )}
            </div>

            {/* 3. Dropdown Produk & Stok */}
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleDropdown('produk')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs sm:text-sm font-bold transition-all ${
                  isActiveGroup(['/admin/produk'])
                    ? 'bg-primary text-white shadow-sm'
                    : openDropdown === 'produk'
                    ? 'bg-tertiary text-primary'
                    : 'text-neutral hover:bg-tertiary hover:text-primary'
                }`}
              >
                <Package className="w-4 h-4" />
                <span>Katalog Produk</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    openDropdown === 'produk' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openDropdown === 'produk' && (
                <div className="absolute left-0 mt-2 w-56 bg-white rounded-3xl shadow-xl border border-tertiary-dark py-2 z-50 animate-in fade-in slide-in-from-top-2">
                  <div className="px-4 py-1.5 text-[10px] font-extrabold text-neutral-muted uppercase tracking-wider">
                    Manajemen Roti
                  </div>
                  <Link
                    href="/admin/produk"
                    onClick={closeDropdown}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-neutral hover:bg-tertiary hover:text-primary transition-colors"
                  >
                    <Package className="w-4 h-4 text-primary" />
                    <div>
                      <span className="block font-bold">Kelola Produk & Stok</span>
                      <span className="block text-[10px] text-neutral-muted">Daftar roti, stok harian & harga</span>
                    </div>
                  </Link>

                  <Link
                    href="/admin/produk/tambah"
                    onClick={closeDropdown}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-neutral hover:bg-tertiary hover:text-primary transition-colors"
                  >
                    <PlusCircle className="w-4 h-4 text-primary" />
                    <div>
                      <span className="block font-bold">Tambah Produk Baru</span>
                      <span className="block text-[10px] text-neutral-muted">Unggah foto & varian roti</span>
                    </div>
                  </Link>
                </div>
              )}
            </div>

            {/* 4. Dropdown Khusus Owner (Laporan, Audit Log) */}
            {isOwner ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggleDropdown('owner')}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs sm:text-sm font-bold transition-all ${
                    isActiveGroup(['/admin/laporan', '/admin/audit-log']) /* , '/admin/profil' */
                      ? 'bg-primary text-white shadow-sm'
                      : openDropdown === 'owner'
                      ? 'bg-tertiary text-primary'
                      : 'text-neutral hover:bg-tertiary hover:text-primary'
                  }`}
                >
                  <TrendingUp className="w-4 h-4" />
                  <span>Menu Owner</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      openDropdown === 'owner' ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {openDropdown === 'owner' && (
                  <div className="absolute right-0 mt-2 w-60 bg-white rounded-3xl shadow-xl border border-tertiary-dark py-2 z-50 animate-in fade-in slide-in-from-top-2">
                    <div className="px-4 py-1.5 text-[10px] font-extrabold text-purple-700 uppercase tracking-wider">
                      Khusus Hak Akses Owner
                    </div>
                    <Link
                      href="/admin/laporan"
                      onClick={closeDropdown}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-neutral hover:bg-tertiary hover:text-primary transition-colors"
                    >
                      <TrendingUp className="w-4 h-4 text-primary" />
                      <div>
                        <span className="block font-bold">Laporan Omzet Penjualan</span>
                        <span className="block text-[10px] text-neutral-muted">Grafik omzet & rincian produk</span>
                      </div>
                    </Link>

                    {/* Profil Toko dinonaktifkan sementara
                    <Link
                      href="/admin/profil"
                      onClick={closeDropdown}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-neutral hover:bg-tertiary hover:text-primary transition-colors"
                    >
                      <Store className="w-4 h-4 text-primary" />
                      <div>
                        <span className="block font-bold">Ubah Profil & Info Toko</span>
                        <span className="block text-[10px] text-neutral-muted">Alamat, telp & penanggung jawab</span>
                      </div>
                    </Link>
                    */}

                    <Link
                      href="/admin/audit-log"
                      onClick={closeDropdown}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-neutral hover:bg-tertiary hover:text-primary transition-colors"
                    >
                      <ShieldAlert className="w-4 h-4 text-primary" />
                      <div>
                        <span className="block font-bold">Audit Log Keamanan</span>
                        <span className="block text-[10px] text-neutral-muted">Rekam jejak aktivitas sistem</span>
                      </div>
                    </Link>
                  </div>
                )}
              </div>
            ) : null /* Menu Info Toko untuk Staff dinonaktifkan sementara:
              <Link
                href="/admin/profil"
                onClick={closeDropdown}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs sm:text-sm font-bold transition-all ${
                  pathname === '/admin/profil'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-neutral hover:bg-tertiary hover:text-primary'
                }`}
              >
                <Store className="w-4 h-4" />
                <span>Info Toko</span>
              </Link>
            */}
          </nav>

          {/* Profil Akun, Katalog Publik, Logout */}
          <div className="hidden lg:flex items-center gap-3">
            <Link
              href="/katalog"
              target="_blank"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-neutral-muted hover:text-primary hover:bg-tertiary transition-colors"
              title="Buka Halaman Katalog Pengunjung di Tab Baru"
            >
              <span>Katalog Publik</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>

            {mounted && user && (
              <div className="flex items-center gap-2.5 pl-3 border-l border-tertiary-dark">
                <div className="text-right">
                  <span className="block text-xs font-bold text-neutral leading-tight">
                    {user.namaLengkap}
                  </span>
                  <span className="block text-[11px] text-neutral-muted font-medium">@{user.username}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-xl text-neutral-muted hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  title="Keluar Sesi"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Tombol Hamburger Mobile */}
          <div className="flex items-center gap-2 lg:hidden">
            {mounted && user && (
              <span className="text-xs font-bold text-primary px-2.5 py-1 bg-tertiary rounded-xl">
                {user.peran}
              </span>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-neutral hover:bg-tertiary"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Menu Mobile */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-tertiary-dark bg-white px-4 py-4 space-y-2 shadow-lg animate-in slide-in-from-top-2">
          <Link
            href="/admin"
            className="flex items-center gap-3 px-3 py-2.5 rounded-2xl text-xs font-bold text-neutral hover:bg-tertiary"
            onClick={() => setMobileMenuOpen(false)}
          >
            <LayoutDashboard className="w-4 h-4 text-primary" />
            <span>Dasbor</span>
          </Link>

          <div className="pt-2 border-t border-tertiary-dark">
            <span className="text-[10px] font-extrabold text-neutral-muted uppercase tracking-wider block px-3 mb-1">
              Operasional
            </span>
            <Link
              href="/admin/kasir"
              className="flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-semibold text-neutral hover:bg-tertiary"
              onClick={() => setMobileMenuOpen(false)}
            >
              <CreditCard className="w-4 h-4 text-primary" />
              <span>Kasir POS</span>
            </Link>
            <Link
              href="/admin/pesanan"
              className="flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-semibold text-neutral hover:bg-tertiary"
              onClick={() => setMobileMenuOpen(false)}
            >
              <ShoppingBag className="w-4 h-4 text-primary" />
              <span>Pesanan Masuk</span>
            </Link>
            <Link
              href="/admin/pengiriman"
              className="flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-semibold text-neutral hover:bg-tertiary"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Truck className="w-4 h-4 text-primary" />
              <span>Pengiriman</span>
            </Link>
            <Link
              href="/admin/transaksi"
              className="flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-semibold text-neutral hover:bg-tertiary"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Receipt className="w-4 h-4 text-primary" />
              <span>Riwayat Transaksi</span>
            </Link>
          </div>

          <div className="pt-2 border-t border-tertiary-dark">
            <span className="text-[10px] font-extrabold text-neutral-muted uppercase tracking-wider block px-3 mb-1">
              Produk & Stok
            </span>
            <Link
              href="/admin/produk"
              className="flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-semibold text-neutral hover:bg-tertiary"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Package className="w-4 h-4 text-primary" />
              <span>Kelola Produk & Stok</span>
            </Link>
            <Link
              href="/admin/produk/tambah"
              className="flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-semibold text-neutral hover:bg-tertiary"
              onClick={() => setMobileMenuOpen(false)}
            >
              <PlusCircle className="w-4 h-4 text-primary" />
              <span>Tambah Produk Baru</span>
            </Link>
          </div>

          {isOwner && (
            <div className="pt-2 border-t border-tertiary-dark">
              <span className="text-[10px] font-extrabold text-neutral-muted uppercase tracking-wider block px-3 mb-1">
                Pengaturan &amp; Laporan Owner
              </span>
              <Link
                href="/admin/laporan"
                className="flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-semibold text-neutral hover:bg-tertiary"
                onClick={() => setMobileMenuOpen(false)}
              >
                <TrendingUp className="w-4 h-4 text-primary" />
                <span>Laporan Penjualan (Owner)</span>
              </Link>
              {/* Profil Toko dinonaktifkan sementara
              <Link
                href="/admin/profil"
                className="flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-semibold text-neutral hover:bg-tertiary"
                onClick={() => setMobileMenuOpen(false)}
              >
                <Store className="w-4 h-4 text-primary" />
                <span>Ubah Profil Toko</span>
              </Link>
              */}
              <Link
                href="/admin/audit-log"
                className="flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-semibold text-neutral hover:bg-tertiary"
                onClick={() => setMobileMenuOpen(false)}
              >
                <ShieldAlert className="w-4 h-4 text-primary" />
                <span>Audit Log Keamanan</span>
              </Link>
            </div>
          )}
          {/* Menu Info Toko mobile untuk Staff dinonaktifkan sementara:
          <div className="pt-2 border-t border-tertiary-dark">
            <span className="text-[10px] font-extrabold text-neutral-muted uppercase tracking-wider block px-3 mb-1">
              Info Toko
            </span>
            <Link
              href="/admin/profil"
              className="flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-semibold text-neutral hover:bg-tertiary"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Store className="w-4 h-4 text-primary" />
              <span>Lihat Profil Toko</span>
            </Link>
          </div>
          */}

          <div className="pt-3 border-t border-tertiary-dark flex items-center justify-between">
            <Link
              href="/katalog"
              target="_blank"
              className="text-xs font-bold text-primary flex items-center gap-1"
              onClick={() => setMobileMenuOpen(false)}
            >
              <span>Buka Katalog Publik</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setMobileMenuOpen(false);
                handleLogout();
              }}
              className="text-rose-600 gap-1 text-xs"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
