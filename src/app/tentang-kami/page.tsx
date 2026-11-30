'use client';

import React from 'react';
import Link from 'next/link';
import { Heart, Sparkles, Award, ShieldCheck, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function TentangKamiPage() {
  return (
    <div className="space-y-16 pb-12">
      {/* Banner Lavender */}
      <section className="bg-bakery-pattern border-b border-tertiary-dark py-14 px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white text-primary text-xs font-bold border border-tertiary-dark">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Kisah Toko Roti Sahabat</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black italic text-primary">
            Tentang Roti Sahabat
          </h1>
          <p className="text-base text-neutral-muted">
            Menghadirkan kehangatan dan kelezatan di setiap gigitan untuk masyarakat Kebumen dan
            sekitarnya.
          </p>
        </div>
      </section>

      {/* Cerita Toko */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-8 sm:p-12 rounded-3xl bg-white border border-tertiary-dark shadow-sm space-y-6">
          <h2 className="text-2xl sm:text-3xl font-black italic text-primary">
            Cerita Hangat dari Dapur Kami
          </h2>
          <div className="space-y-4 text-sm sm:text-base text-neutral/80 leading-relaxed">
            <p>
              Toko Roti Sahabat berawal dari kecintaan keluarga dalam meracik resep roti klasik
              rumahan yang kaya rasa dan bertekstur lembut. Berlokasi di jantung kota Kebumen, kami
              berkomitmen menyajikan produk berkualitas tinggi dengan harga yang bersahabat bagi
              semua pelanggan.
            </p>
            <p>
              Setiap produk kami mulai dari Roti Sobek, Bolen Pisang Cokelat, Bolu Gulung Pandan Keju,
              hingga Kue Kering dikerjakan dengan penuh ketelitian oleh baker berpengalaman. Kami
              menolak penggunaan bahan pengawet berbahaya demi menjaga kesehatan dan keaslian cita
              rasa.
            </p>
            <p>
              Kini, dengan hadirnya katalog digital ini, kami ingin memudahkan seluruh sahabat
              pelanggan kami untuk melihat menu dan stok harian secara transparan dan praktis.
            </p>
          </div>
        </div>
      </section>

      {/* 3 Nilai Utama */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-3xl bg-tertiary border border-tertiary-dark text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-white text-primary mx-auto flex items-center justify-center font-bold">
              ≡ƒÑû
            </div>
            <h3 className="font-black italic text-xl text-primary">Fresh Harian</h3>
            <p className="text-xs text-neutral-muted">
              Roti dipanggang segar setiap pagi untuk menjamin kelembutan optimal.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-tertiary border border-tertiary-dark text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-white text-primary mx-auto flex items-center justify-center font-bold">
              Γ¡É
            </div>
            <h3 className="font-black italic text-xl text-primary">Enak & Istimewa</h3>
            <p className="text-xs text-neutral-muted">
              Resep teruji dengan butter premium dan isian cokelat keju melimpah.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-tertiary border border-tertiary-dark text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-white text-primary mx-auto flex items-center justify-center font-bold">
              ≡ƒñ¥
            </div>
            <h3 className="font-black italic text-xl text-primary">Terpercaya</h3>
            <p className="text-xs text-neutral-muted">
              Pelayanan ramah dan harga jujur bersahabat untuk seluruh keluarga.
            </p>
          </div>
        </div>
      </section>

      {/* Ajakan Kunjungi */}
      <section className="max-w-3xl mx-auto px-4 text-center space-y-4">
        <h3 className="text-2xl font-black italic text-primary">Kunjungi Gerai Toko Kami</h3>
        <p className="text-sm text-neutral-muted">
          Aroma harum roti hangat siap menyambut Anda setiap hari di Jl. Kutoarjo No. 8 Jatisari,
          Kebumen.
        </p>
        <Link href="/kontak">
          <Button variant="primary" size="lg" className="gap-2">
            <span>Buka Halaman Kontak & Lokasi</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </section>
    </div>
  );
}