'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { AdminNavbar } from '@/components/layout/AdminNavbar';

export function AppLayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminArea = pathname.startsWith('/admin');

  if (isAdminArea) {
    return (
      <div className="min-h-screen flex flex-col bg-neutral-light text-neutral">
        <AdminNavbar />
        <main className="flex-1">{children}</main>
        <footer className="py-4 border-t border-tertiary-dark bg-white text-center text-[11px] text-neutral-muted">
          Backoffice Toko Roti Sahabat Kebumen &copy; {new Date().getFullYear()} &bull; Akses Terbatas Pengelola
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
