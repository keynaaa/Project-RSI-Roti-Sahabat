'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { SWRConfig } from 'swr';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { AdminNavbar } from '@/components/layout/AdminNavbar';
import { useAuthStore } from '@/store/useAuthStore';

const PROTECTED_PREFIXES = ['/admin', '/keranjang', '/pesanan', '/profil', '/lacak'];

export function AppLayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, token, hasHydrated, cekValiditasSesi, syncFromStorage } = useAuthStore();
  const isAdminArea = pathname.startsWith('/admin');

  const [swrEpoch, setSwrEpoch] = useState(0);
  const prevAuthIdentityRef = useRef<string | null>(null);
  const currentAuthIdentity = user ? `${user.id}:${user.peran}:${token || ''}` : 'guest';

  // Reset cache SWR & remount komponen saat akun berubah (login / logout / ganti akun)
  useEffect(() => {
    if (!hasHydrated) return;
    if (prevAuthIdentityRef.current === null) {
      prevAuthIdentityRef.current = currentAuthIdentity;
      return;
    }
    if (prevAuthIdentityRef.current !== currentAuthIdentity) {
      prevAuthIdentityRef.current = currentAuthIdentity;
      setSwrEpoch((prev) => prev + 1);
      router.refresh();
    }
  }, [hasHydrated, currentAuthIdentity, router]);

  // Sinkronkan sesi lintas tab dan cek otomatis kedaluwarsa 24 jam / ganti hari
  useEffect(() => {
    if (!hasHydrated) return;

    const periksaSesi = () => {
      syncFromStorage();
      const masihAdaUser = Boolean(useAuthStore.getState().user);
      if (!masihAdaUser) {
        if (PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))) {
          router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
        }
        return;
      }
      const valid = cekValiditasSesi();
      if (!valid) {
        fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
        if (PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))) {
          router.replace(`/login?expired=1&redirect=${encodeURIComponent(pathname)}`);
        }
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (
        e.key === 'roti_sahabat_auth_session' ||
        e.key === 'token_auth' ||
        e.key === null
      ) {
        syncFromStorage();
      }
    };

    periksaSesi();
    window.addEventListener('focus', periksaSesi);
    window.addEventListener('storage', handleStorage);
    const interval = setInterval(periksaSesi, 60 * 1000);

    return () => {
      window.removeEventListener('focus', periksaSesi);
      window.removeEventListener('storage', handleStorage);
      clearInterval(interval);
    };
  }, [hasHydrated, pathname, cekValiditasSesi, syncFromStorage, router]);

  useEffect(() => {
    if (!isAdminArea || !hasHydrated) return;
    if (!user) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
      return;
    }
    if (user.peran === 'Customer') {
      router.replace('/');
    }
  }, [isAdminArea, hasHydrated, user, pathname, router]);

  if (isAdminArea) {
    if (!hasHydrated || !user || user.peran === 'Customer') {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-neutral-light text-neutral">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-bold text-neutral-muted">Memeriksa hak akses...</span>
        </div>
      );
    }

    return (
      <SWRConfig key={swrEpoch} value={{ provider: () => new Map() }}>
        <div className="min-h-screen flex flex-col bg-neutral-light text-neutral">
          <AdminNavbar />
          <main className="flex-1">{children}</main>
          <footer className="py-4 border-t border-tertiary-dark bg-white text-center text-[11px] text-neutral-muted">
            Backoffice Toko Roti Sahabat Kebumen &copy; {new Date().getFullYear()} &bull; Akses Terbatas Pengelola
          </footer>
        </div>
      </SWRConfig>
    );
  }

  return (
    <SWRConfig key={swrEpoch} value={{ provider: () => new Map() }}>
      <div className="min-h-screen flex flex-col bg-white text-neutral">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </div>
    </SWRConfig>
  );
}
