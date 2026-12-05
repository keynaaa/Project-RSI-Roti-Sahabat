'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ShoppingBag, Menu as MenuIcon, X, User, LogOut, ChevronDown } from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';
import { useAuthStore } from '@/store/useAuthStore';
import { Button } from '@/components/ui/Button';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [adminDropdownOpen, setAdminDropdownOpen] = useState(false);
  const [customerDropdownOpen, setCustomerDropdownOpen] = useState(false);

  const cartItemsCount = useCartStore((state) => state.hitungJumlahItem());
  const { user, clearAuth } = useAuthStore();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (e) {
      // ignore network error
    }
    clearAuth();
    router.replace('/login');
    router.refresh();
  };

  const navItemClass = (path: string) => {
    const isActive = pathname === path || (path !== '/' && pathname.startsWith(path));
    return `px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 ${
      isActive
        ? 'bg-primary text-white shadow-sm'
        : 'text-neutral hover:bg-tertiary hover:text-primary'
    }`;
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-tertiary-dark shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo Roti Sahabat */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-11 h-11 rounded-2xl bg-primary flex items-center justify-center text-white font-black text-xl shadow-md group-hover:scale-105 transition-transform">
              🍞
            </div>
            <div>
              <span className="text-2xl font-black italic tracking-tight text-primary block leading-tight">
                ROTI SAHABAT
              </span>
              <span className="text-[10px] tracking-widest font-extrabold text-neutral-muted block">
                FRESH • ENAK • TERPERCAYA
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            <Link href="/" className={navItemClass('/')}>
              Beranda
            </Link>
            <Link href="/katalog" className={navItemClass('/katalog')}>
              Katalog
            </Link>
            <Link href="/favorit" className={navItemClass('/favorit')}>
              Favorit
            </Link>
            <Link href="/kontak" className={navItemClass('/kontak')}>
              Kontak
            </Link>
            <Link href="/tentang-kami" className={navItemClass('/tentang-kami')}>
              Tentang Kami
            </Link>

            {/* Menu Pengelolaan (Khusus Owner & Staff) */}
            {mounted && user && (user.peran === 'Owner' || user.peran === 'Staff') && (
              <div className="relative ml-2">
                <button
                  onClick={() => setAdminDropdownOpen(!adminDropdownOpen)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                    pathname.startsWith('/admin')
                      ? 'bg-primary text-white shadow-sm'
                      : 'bg-tertiary text-primary hover:bg-tertiary-dark'
                  }`}
                >
                  <span>Kelola Toko</span>
                  <ChevronDown className="w-4 h-4" />
                </button>

                {adminDropdownOpen && (
                  <div
                    className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-tertiary-dark py-2 z-50 animate-in fade-in slide-in-from-top-2"
                    onMouseLeave={() => setAdminDropdownOpen(false)}
                  >
                    <div className="px-4 py-2 border-b border-tertiary-dark text-xs text-neutral-muted">
                      Peran: <strong className="text-primary">{user.peran}</strong> ({user.namaLengkap})
                    </div>
                    <Link
                      href="/admin"
                      className="block px-4 py-2 text-sm text-neutral hover:bg-tertiary hover:text-primary font-medium"
                      onClick={() => setAdminDropdownOpen(false)}
                    >
                      📊 Dasbor Ringkasan
                    </Link>
                    <Link
                      href="/admin/produk"
                      className="block px-4 py-2 text-sm text-neutral hover:bg-tertiary hover:text-primary font-medium"
                      onClick={() => setAdminDropdownOpen(false)}
                    >
                      📦 Kelola Produk & Stok
                    </Link>
                    <Link
                      href="/admin/pesanan"
                      className="block px-4 py-2 text-sm text-neutral hover:bg-tertiary hover:text-primary font-medium"
                      onClick={() => setAdminDropdownOpen(false)}
                    >
                      🛒 Pesanan Masuk
                    </Link>
                    <Link
                      href="/admin/kasir"
                      className="block px-4 py-2 text-sm text-neutral hover:bg-tertiary hover:text-primary font-medium"
                      onClick={() => setAdminDropdownOpen(false)}
                    >
                      💳 Kasir (POS)
                    </Link>
                    <Link
                      href="/admin/transaksi"
                      className="block px-4 py-2 text-sm text-neutral hover:bg-tertiary hover:text-primary font-medium"
                      onClick={() => setAdminDropdownOpen(false)}
                    >
                      📜 Riwayat Transaksi
                    </Link>
                    <Link
                      href="/admin/pengiriman"
                      className="block px-4 py-2 text-sm text-neutral hover:bg-tertiary hover:text-primary font-medium"
                      onClick={() => setAdminDropdownOpen(false)}
                    >
                      🚚 Kelola Pengiriman
                    </Link>
                    <Link
                      href="/lacak"
                      className="block px-4 py-2 text-sm text-neutral hover:bg-tertiary hover:text-primary font-medium"
                      onClick={() => setAdminDropdownOpen(false)}
                    >
                      🔍 Lacak Pesanan
                    </Link>
                    {user.peran === 'Owner' && (
                      <>
                        <div className="my-1 border-t border-tertiary-dark" />
                        <Link
                          href="/admin/laporan"
                          className="block px-4 py-2 text-sm text-neutral hover:bg-tertiary hover:text-primary font-medium"
                          onClick={() => setAdminDropdownOpen(false)}
                        >
                          📈 Laporan Penjualan (Owner)
                        </Link>
                        <Link
                          href="/admin/audit-log"
                          className="block px-4 py-2 text-sm text-neutral hover:bg-tertiary hover:text-primary font-medium"
                          onClick={() => setAdminDropdownOpen(false)}
                        >
                          🛡️ Audit Log Sistem (Owner)
                        </Link>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
            {/* Menu Pelanggan (Jika Login Sebagai Customer) */}
            {mounted && user && user.peran === 'Customer' && (
              <div className="relative ml-2">
                <button
                  onClick={() => setCustomerDropdownOpen(!customerDropdownOpen)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                    pathname.startsWith('/pesanan') ||
                    pathname.startsWith('/lacak') ||
                    pathname.startsWith('/profil')
                      ? 'bg-primary text-white shadow-sm'
                      : 'bg-tertiary text-primary hover:bg-tertiary-dark'
                  }`}
                >
                  <span>Akun &amp; Pesanan</span>
                  <ChevronDown className="w-4 h-4" />
                </button>

                {customerDropdownOpen && (
                  <div
                    className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-tertiary-dark py-2 z-50 animate-in fade-in slide-in-from-top-2"
                    onMouseLeave={() => setCustomerDropdownOpen(false)}
                  >
                    <div className="px-4 py-2 border-b border-tertiary-dark text-xs text-neutral-muted">
                      Halo, <strong className="text-primary">{user.namaLengkap || user.username}</strong>
                    </div>
                    <Link
                      href="/pesanan"
                      className="block px-4 py-2 text-sm text-neutral hover:bg-tertiary hover:text-primary font-medium"
                      onClick={() => setCustomerDropdownOpen(false)}
                    >
                      🧾 Pesanan Saya
                    </Link>
                    <Link
                      href="/lacak"
                      className="block px-4 py-2 text-sm text-neutral hover:bg-tertiary hover:text-primary font-medium"
                      onClick={() => setCustomerDropdownOpen(false)}
                    >
                      🚚 Lacak Pesanan
                    </Link>
                    <Link
                      href="/profil"
                      className="block px-4 py-2 text-sm text-neutral hover:bg-tertiary hover:text-primary font-medium"
                      onClick={() => setCustomerDropdownOpen(false)}
                    >
                      👤 Profil &amp; Kata Sandi
                    </Link>
                  </div>
                )}
              </div>
            )}
          </nav>

          {/* Action Right: Cart & Login/Profile */}
          <div className="flex items-center gap-3">
            {/* Cart Button */}
            <Link
              href={mounted && user ? '/keranjang' : '/login?redirect=/keranjang'}
              className="relative p-2.5 rounded-full bg-tertiary text-primary hover:bg-tertiary-dark transition-colors flex items-center justify-center"
              aria-label="Keranjang Belanja"
            >
              <ShoppingBag className="w-5 h-5" />
              {mounted && user && cartItemsCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-primary text-white text-[11px] font-black w-5 h-5 rounded-full flex items-center justify-center shadow-sm">
                  {cartItemsCount > 99 ? '99+' : cartItemsCount}
                </span>
              )}
            </Link>

            {/* Auth Button */}
            {mounted && user ? (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href={user.peran === 'Customer' ? '/profil' : '/admin'}
                  className="text-xs font-semibold px-3 py-1.5 rounded-full bg-tertiary text-primary hover:bg-tertiary-dark transition-colors"
                >
                  {user.namaLengkap || user.username}
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  className="text-neutral hover:text-red-600 gap-1"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Keluar</span>
                </Button>
              </div>
            ) : (
              <Link href="/login" className="hidden sm:inline-flex">
                <Button variant="primary" size="sm" className="gap-1.5">
                  <User className="w-4 h-4" />
                  <span>Masuk</span>
                </Button>
              </Link>
            )}

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-2xl lg:hidden text-neutral hover:bg-tertiary"
              aria-label="Buka Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <MenuIcon className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-tertiary-dark bg-white px-4 pt-3 pb-6 space-y-2 animate-in slide-in-from-top-4">
          <Link
            href="/"
            className="block px-4 py-2.5 rounded-2xl text-sm font-semibold hover:bg-tertiary"
            onClick={() => setMobileMenuOpen(false)}
          >
            Beranda
          </Link>
          <Link
            href="/katalog"
            className="block px-4 py-2.5 rounded-2xl text-sm font-semibold hover:bg-tertiary"
            onClick={() => setMobileMenuOpen(false)}
          >
            Katalog Produk
          </Link>
          <Link
            href="/favorit"
            className="block px-4 py-2.5 rounded-2xl text-sm font-semibold hover:bg-tertiary"
            onClick={() => setMobileMenuOpen(false)}
          >
            Menu Pilihan
          </Link>
          <Link
            href="/kontak"
            className="block px-4 py-2.5 rounded-2xl text-sm font-semibold hover:bg-tertiary"
            onClick={() => setMobileMenuOpen(false)}
          >
            Kontak Toko
          </Link>
          <Link
            href="/tentang-kami"
            className="block px-4 py-2.5 rounded-2xl text-sm font-semibold hover:bg-tertiary"
            onClick={() => setMobileMenuOpen(false)}
          >
            Tentang Kami
          </Link>

          {mounted && user && user.peran === 'Customer' && (
            <div className="pt-3 border-t border-tertiary-dark space-y-1">
              <div className="px-4 py-1 text-xs font-bold text-primary uppercase tracking-wider">
                Akun &amp; Pesanan
              </div>
              <Link
                href="/pesanan"
                className="block px-4 py-2 rounded-2xl text-sm font-medium hover:bg-tertiary"
                onClick={() => setMobileMenuOpen(false)}
              >
                🧾 Pesanan Saya
              </Link>
              <Link
                href="/lacak"
                className="block px-4 py-2 rounded-2xl text-sm font-medium hover:bg-tertiary"
                onClick={() => setMobileMenuOpen(false)}
              >
                🚚 Lacak Pesanan
              </Link>
              <Link
                href="/profil"
                className="block px-4 py-2 rounded-2xl text-sm font-medium hover:bg-tertiary"
                onClick={() => setMobileMenuOpen(false)}
              >
                👤 Profil Saya
              </Link>
            </div>
          )}

          {mounted && user && (user.peran === 'Owner' || user.peran === 'Staff') && (
            <div className="pt-3 border-t border-tertiary-dark space-y-1">
              <div className="px-4 py-1 text-xs font-bold text-primary uppercase tracking-wider">
                Menu Pengelolaan ({user.peran})
              </div>
              <Link
                href="/admin"
                className="block px-4 py-2 rounded-2xl text-sm font-medium hover:bg-tertiary"
                onClick={() => setMobileMenuOpen(false)}
              >
                📊 Dasbor
              </Link>
              <Link
                href="/admin/produk"
                className="block px-4 py-2 rounded-2xl text-sm font-medium hover:bg-tertiary"
                onClick={() => setMobileMenuOpen(false)}
              >
                📦 Kelola Produk
              </Link>
              <Link
                href="/admin/pesanan"
                className="block px-4 py-2 rounded-2xl text-sm font-medium hover:bg-tertiary"
                onClick={() => setMobileMenuOpen(false)}
              >
                🛒 Pesanan Masuk
              </Link>
              <Link
                href="/admin/kasir"
                className="block px-4 py-2 rounded-2xl text-sm font-medium hover:bg-tertiary"
                onClick={() => setMobileMenuOpen(false)}
              >
                💳 Kasir
              </Link>
              <Link
                href="/admin/transaksi"
                className="block px-4 py-2 rounded-2xl text-sm font-medium hover:bg-tertiary"
                onClick={() => setMobileMenuOpen(false)}
              >
                📜 Riwayat Transaksi
              </Link>
              <Link
                href="/admin/pengiriman"
                className="block px-4 py-2 rounded-2xl text-sm font-medium hover:bg-tertiary"
                onClick={() => setMobileMenuOpen(false)}
              >
                🚚 Pengiriman
              </Link>
              {user.peran === 'Owner' && (
                <>
                  <Link
                    href="/admin/laporan"
                    className="block px-4 py-2 rounded-2xl text-sm font-medium hover:bg-tertiary"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    📈 Laporan Penjualan
                  </Link>
                  <Link
                    href="/admin/audit-log"
                    className="block px-4 py-2 rounded-2xl text-sm font-medium hover:bg-tertiary"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    🛡️ Audit Log
                  </Link>
                </>
              )}
            </div>
          )}

          <div className="pt-3 border-t border-tertiary-dark">
            {mounted && user ? (
              <Button variant="danger" size="md" className="w-full" onClick={handleLogout}>
                Keluar ({user.username})
              </Button>
            ) : (
              <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="primary" size="md" className="w-full">
                  Masuk / Daftar Pelanggan
                </Button>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
