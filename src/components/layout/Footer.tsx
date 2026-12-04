'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { MapPin, Phone } from 'lucide-react';
import { Instagram } from '@/components/ui/InstagramIcon';
import { useAuthStore } from '@/store/useAuthStore';

export function Footer() {
  const [mounted, setMounted] = useState(false);
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <footer className="bg-neutral text-white mt-20 border-t border-primary/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand Info */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-primary flex items-center justify-center text-white text-xl font-black">
                🍞
              </div>
              <div>
                <span className="text-xl font-black italic tracking-tight text-white block">
                  ROTI SAHABAT
                </span>
                <span className="text-[10px] tracking-widest font-bold text-tertiary block">
                  FRESH • ENAK • TERPERCAYA
                </span>
              </div>
            </div>
            <p className="text-sm text-neutral-light/80 leading-relaxed max-w-sm">
              Menghadirkan aneka roti, bolu gulung, bolen, dan kue kering berkualitas tinggi dengan
              bahan pilihan terbaik dan resep istimewa sejak hari pertama.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-base font-bold text-tertiary mb-4 tracking-wider uppercase">
              Tautan Cepat
            </h4>
            <ul className="space-y-2 text-sm text-neutral-light/80">
              <li>
                <Link href="/katalog" className="hover:text-white transition-colors">
                  Katalog Roti & Bolu
                </Link>
              </li>
              <li>
                <Link href="/favorit" className="hover:text-white transition-colors">
                  Menu Favorit Pilihan
                </Link>
              </li>
              {mounted && user && (
                <li>
                  <Link href="/lacak" className="hover:text-white transition-colors">
                    Lacak Resi Pengiriman
                  </Link>
                </li>
              )}
              <li>
                <Link href="/kontak" className="hover:text-white transition-colors">
                  Lokasi & Hubungi Kami
                </Link>
              </li>
              <li>
                <Link href="/tentang-kami" className="hover:text-white transition-colors">
                  Tentang Roti Sahabat
                </Link>
              </li>
            </ul>
          </div>

          {/* Kontak & Alamat */}
          <div>
            <h4 className="text-base font-bold text-tertiary mb-4 tracking-wider uppercase">
              Alamat & Kontak
            </h4>
            <div className="space-y-3 text-sm text-neutral-light/80">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-5 h-5 text-tertiary shrink-0 mt-0.5" />
                <span>Kedungjati, Jatisari, Kec. Kebumen, Kabupaten Kebumen, Jawa Tengah</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-5 h-5 text-secondary shrink-0" />
                <a
                  href="https://wa.me/6285799402313"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-secondary transition-colors"
                >
                  WhatsApp: 0857-9940-2313
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Instagram className="w-5 h-5 text-pink-400 shrink-0" />
                <a
                  href="https://instagram.com/rotisahabat_kebumen"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-pink-400 transition-colors"
                >
                  @rotisahabat_kebumen
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-xs text-neutral-light/60 gap-4">
          <p>© {new Date().getFullYear()} Toko Roti Sahabat Kebumen. Hak Cipta Dilindungi.</p>
          <p>Dibuat untuk Praktikum Rekayasa Sistem Informasi (RSI) • PRD v1.2</p>
        </div>
      </div>
    </footer>
  );
}
