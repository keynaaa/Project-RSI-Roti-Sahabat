'use client';

import React from 'react';
import { MapPin, MessageCircle, Clock, ExternalLink } from 'lucide-react';
import { Instagram } from '@/components/ui/InstagramIcon';
import { Button } from '@/components/ui/Button';

export default function KontakPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="text-center space-y-2">
        <span className="text-xs font-bold uppercase tracking-widest text-primary">
          Hubungi Kami
        </span>
        <h1 className="text-3xl sm:text-4xl font-black italic text-primary">
          Lokasi Gerai & Kontak Roti Sahabat
        </h1>
        <p className="text-sm text-neutral-muted max-w-lg mx-auto">
          Silakan hubungi kami untuk pesanan khusus, hantaran, atau kunjungi gerai kami di Kebumen.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Panel Lokasi Besar sesuai Mockup & PRD SCR-08 */}
        <div className="p-8 sm:p-10 rounded-3xl bg-tertiary border border-tertiary-dark space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white text-primary flex items-center justify-center shadow-xs">
              <MapPin className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-2xl font-black italic text-primary">Lokasi Toko Kami</h2>
              <p className="text-xs font-semibold text-neutral-muted">Kebumen, Jawa Tengah</p>
            </div>
          </div>

          <div className="space-y-2 text-sm text-neutral">
            <p className="font-bold text-base">Toko Roti Sahabat Kebumen</p>
            <p className="text-neutral-muted leading-relaxed">
              Kedungjati, Jatisari, Kec. Kebumen, Kabupaten Kebumen, Jawa Tengah 54317.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-neutral-muted bg-white/80 p-3 rounded-2xl border border-tertiary-dark">
            <Clock className="w-4 h-4 text-primary shrink-0" />
            <span>Buka Setiap Hari: Pukul 07.00 - 21.00 WIB</span>
          </div>

          {/* Dummy Map Visual Container */}
          <div className="aspect-16/9 rounded-2xl bg-white border border-tertiary-dark overflow-hidden flex flex-col items-center justify-center text-center p-6 space-y-3">
            <span className="text-4xl">≡ƒù║∩╕Å</span>
            <div>
              <p className="font-bold text-sm text-neutral">Peta Gerai Roti Sahabat</p>
              <p className="text-xs text-neutral-muted">Dekat Alun-Alun & Pusat Kota Kebumen</p>
            </div>
          </div>

          <a
            href="https://maps.app.goo.gl/XDzTFdQW5XG64kCz9?g_st=aw"
            target="_blank"
            rel="noreferrer"
            className="block"
          >
            <Button variant="primary" size="lg" className="w-full gap-2">
              <ExternalLink className="w-4 h-4" />
              <span>Buka di Google Maps</span>
            </Button>
          </a>
        </div>

        {/* Panel Kanan: Dua Kapsul Lavender Bertumpuk (WhatsApp & Instagram) */}
        <div className="space-y-6">
          {/* Kapsul WhatsApp */}
          <div className="p-8 rounded-3xl bg-tertiary border border-tertiary-dark space-y-4 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#25D366] text-white flex items-center justify-center shadow-xs">
                <MessageCircle className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-xl font-black italic text-primary">Chat via WhatsApp</h3>
                <p className="text-xs text-neutral-muted">Respon cepat setiap jam operasional toko</p>
              </div>
            </div>
            <p className="text-sm text-neutral/80">
              Pemesanan cepat, konsultasi pesanan partai besar/acara hajatan, dan konfirmasi ongkir.
            </p>
            <a
              href="https://wa.me/6285799402313?text=Halo%20Toko%20Roti%20Sahabat,%20saya%20ingin%20bertanya%20produk"
              target="_blank"
              rel="noreferrer"
              className="block"
            >
              <Button variant="secondary" size="md" className="w-full font-bold gap-2">
                <span>Hubungi 0857-9940-2313</span>
              </Button>
            </a>
          </div>

          {/* Kapsul Instagram */}
          <div className="p-8 rounded-3xl bg-tertiary border border-tertiary-dark space-y-4 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 text-white flex items-center justify-center shadow-xs">
                <Instagram className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-xl font-black italic text-primary">Instagram Resmi</h3>
                <p className="text-xs text-neutral-muted">Lihat foto produk dan info promo terbaru</p>
              </div>
            </div>
            <p className="text-sm text-neutral/80">
              Ikuti Instagram kami untuk update menu musiman, diskon khusus, dan cerita dapur roti.
            </p>
            <a
              href="https://instagram.com/rotisahabat_kebumen"
              target="_blank"
              rel="noreferrer"
              className="block"
            >
              <Button variant="outline" size="md" className="w-full gap-2">
                <span>Kunjungi @rotisahabat_kebumen</span>
              </Button>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}