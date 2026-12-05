'use client';

import React from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import { Heart, ArrowRight } from 'lucide-react';
import { fetcher } from '@/lib/api';
import { ProdukItem } from '@/types';
import { ProductCard } from '@/components/katalog/ProductCard';
import { Button } from '@/components/ui/Button';

export default function FavoritPage() {
  const { data: rawData, isLoading } = useSWR<any>('/api/produk?favorit=true&limit=20', fetcher, {
    refreshInterval: 5000,
  });

  const produkList: ProdukItem[] = Array.isArray(rawData) ? rawData : rawData?.items || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Judul Pil Ungu dengan Ikon Hati sesuai PRD */}
      <div className="text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-primary text-white text-sm font-bold shadow-md">
          <Heart className="w-4 h-4 fill-white text-white" />
          <span>Menu Favorit Pilihan Sahabat</span>
        </div>
        <h1 className="text-3xl font-black italic text-primary">
          Paling Banyak Disukai Pelanggan
        </h1>
        <p className="text-sm text-neutral-muted max-w-lg mx-auto">
          Daftar menu terlaris dan paling banyak dibeli oleh pelanggan setia Roti Sahabat.
          Data diperbarui secara otomatis berdasarkan transaksi belanja riil pelanggan.
        </p>
      </div>

      {/* Grid Produk Pilihan */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="rounded-3xl bg-tertiary/60 animate-pulse aspect-3/4" />
          ))}
        </div>
      ) : produkList && produkList.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {produkList.map((p) => (
            <ProductCard key={p.idProduk} produk={p} />
          ))}
        </div>
      ) : (
        <div className="text-center py-12 rounded-3xl bg-tertiary border border-tertiary-dark">
          <span className="text-4xl block mb-2">≡ƒì₧</span>
          <p className="font-bold text-primary">Belum ada produk favorit saat ini.</p>
        </div>
      )}

      <div className="text-center pt-6">
        <Link href="/katalog">
          <Button variant="outline" size="lg" className="gap-2">
            <span>Lihat Semua Menu Katalog</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </div>
    </div>
  );
}