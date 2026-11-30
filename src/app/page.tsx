'use client';

import React from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import { ArrowRight, Sparkles, Heart, MapPin, Award, Clock, ThumbsUp } from 'lucide-react';
import { fetcher } from '@/lib/api';
import { ProdukItem } from '@/types';
import { ProductCard } from '@/components/katalog/ProductCard';
import { Button } from '@/components/ui/Button';

export default function HomePage() {
  const { data: rawData, isLoading } = useSWR<any>('/api/produk?favorit=true&limit=8', fetcher, {
    refreshInterval: 5000,
  });

  const produkList: ProdukItem[] = Array.isArray(rawData) ? rawData : rawData?.items || [];

  const categories = [
    { nama: 'Roti', icon: '≡ƒì₧', deskripsi: 'Roti manis, tawar, sobek, & isi' },
    { nama: 'Bolu', icon: '≡ƒì░', deskripsi: 'Bolu gulung & cake jadoel lembut' },
    { nama: 'Kue Kering', icon: '≡ƒì¬', deskripsi: 'Nastar, kastengel, & semprit renyah' },
    { nama: 'Bolen', icon: '≡ƒÑÉ', deskripsi: 'Bolen pisang cokelat & keju gurih' },
  ];

  return (
    <div className="space-y-16 pb-12">
      {/* Hero Banner Lavender */}
      <section className="bg-bakery-pattern border-b border-tertiary-dark py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white text-primary text-xs font-bold border border-tertiary-dark shadow-xs animate-bounce">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Kelezatan Roti Asli Kebumen Setiap Hari</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-black italic tracking-tight text-primary leading-tight">
            ROTI SAHABAT
          </h1>

          <p className="text-xl sm:text-2xl font-bold tracking-widest text-neutral uppercase">
            Fresh ΓÇó Enak ΓÇó Terpercaya
          </p>

          <p className="text-base sm:text-lg text-neutral-muted max-w-2xl mx-auto">
            Dipanggang segar setiap pagi dengan bahan berkualitas premium tanpa bahan pengawet.
            Teman setia untuk sarapan, santai sore, dan hantaran keluarga.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <Link href="/katalog">
              <Button variant="primary" size="lg" className="gap-2 shadow-md hover:scale-105">
                <span>Lihat Katalog Produk</span>
                <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
            <Link href="/kontak">
              <Button variant="outline" size="lg" className="hover:scale-105">
                Hubungi Kami
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Kategori Unggulan */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <span className="text-xs font-bold uppercase tracking-widest text-primary block mb-1">
            Pilihan Produk
          </span>
          <h2 className="text-2xl sm:text-3xl font-black italic text-primary">
            Kategori Lezat Roti Sahabat
          </h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {categories.map((cat) => (
            <Link
              key={cat.nama}
              href={`/katalog?kategori=${encodeURIComponent(cat.nama)}`}
              className="group p-6 rounded-3xl bg-tertiary border border-tertiary-dark hover:bg-white hover:shadow-md transition-all text-center flex flex-col items-center justify-center gap-3"
            >
              <span className="text-4xl group-hover:scale-125 transition-transform duration-200">
                {cat.icon}
              </span>
              <h3 className="font-bold text-lg text-primary">{cat.nama}</h3>
              <p className="text-xs text-neutral-muted line-clamp-2">{cat.deskripsi}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Menu Favorit Pilihan Sahabat */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-tertiary text-primary text-xs font-bold mb-2">
              <Heart className="w-3.5 h-3.5 fill-primary text-primary" />
              <span>Pilihan Sahabat Terfavorit</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black italic text-primary">
              Menu Terlaris & Rekomendasi
            </h2>
          </div>
          <Link href="/katalog" className="text-sm font-bold text-primary hover:underline flex items-center gap-1">
            <span>Lihat Semua Menu</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="rounded-3xl bg-tertiary/60 animate-pulse aspect-3/4" />
            ))}
          </div>
        ) : produkList && produkList.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {produkList.slice(0, 8).map((p) => (
              <ProductCard key={p.idProduk} produk={p} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 rounded-3xl bg-tertiary border border-tertiary-dark">
            <span className="text-4xl block mb-2">≡ƒì₧</span>
            <p className="font-bold text-primary">Belum ada produk yang ditampilkan.</p>
          </div>
        )}
      </section>

      {/* Nilai Utama Roti Sahabat */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-tertiary border border-tertiary-dark p-8 sm:p-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div className="flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-white text-primary flex items-center justify-center shadow-xs">
                <Clock className="w-7 h-7" />
              </div>
              <h3 className="font-black italic text-xl text-primary">Fresh Setiap Hari</h3>
              <p className="text-sm text-neutral-muted max-w-xs">
                Diproduksi harian dengan umur simpan terjaga sehingga roti selalu lembut dan lezat.
              </p>
            </div>

            <div className="flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-white text-primary flex items-center justify-center shadow-xs">
                <Award className="w-7 h-7" />
              </div>
              <h3 className="font-black italic text-xl text-primary">Bahan Berkualitas</h3>
              <p className="text-sm text-neutral-muted max-w-xs">
                Hanya menggunakan tepung premium, mentega murni, dan isian cokelat keju berkualitas.
              </p>
            </div>

            <div className="flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-white text-primary flex items-center justify-center shadow-xs">
                <ThumbsUp className="w-7 h-7" />
              </div>
              <h3 className="font-black italic text-xl text-primary">Harga Bersahabat</h3>
              <p className="text-sm text-neutral-muted max-w-xs">
                Cita rasa istimewa dengan harga terjangkau bagi seluruh lapisan masyarakat Kebumen.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Lokasi Toko Singkat */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-white border border-tertiary-dark p-6 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
          <div className="space-y-2 text-center md:text-left">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-primary bg-tertiary px-3 py-1 rounded-full">
              <MapPin className="w-4 h-4 text-primary" />
              <span>Lokasi Gerai Toko</span>
            </div>
            <h3 className="text-2xl font-black italic text-primary">Kunjungi Toko Roti Sahabat</h3>
            <p className="text-neutral-muted text-sm max-w-md">
              Jl. Kutoarjo No. 8 Jatisari, Kebumen, Jawa Tengah. Buka setiap hari pukul 07.00 - 21.00 WIB.
            </p>
          </div>
          <Link href="/kontak">
            <Button variant="primary" size="md" className="gap-2 shrink-0">
              <span>Buka di Peta & Hubungi</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}