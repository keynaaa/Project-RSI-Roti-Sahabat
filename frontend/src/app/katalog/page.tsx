'use client';

import React, { useState, useEffect } from 'react';
import useSWR from 'swr';
import { Search, Sparkles } from 'lucide-react';
import { fetcher } from '@/lib/api';
import { ProdukItem } from '@/types';
import { ProductCard } from '@/components/katalog/ProductCard';

export default function KatalogPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const kat = params.get('kategori');
    if (kat) setSelectedCategory(kat);
    const q = params.get('q');
    if (q) setSearchQuery(q);
  }, []);

  // SWR polling berkala setiap 5 detik (NFR PRD: data mutakhir max 5 detik)
  const apiUrl = `/api/produk?kategori=${encodeURIComponent(
    selectedCategory === 'Semua' ? '' : selectedCategory
  )}&q=${encodeURIComponent(searchQuery)}`;

  const { data: rawKatalog, isLoading, error } = useSWR<any>(apiUrl, fetcher, {
    refreshInterval: 5000,
    revalidateOnFocus: true,
  });

  const produkList: ProdukItem[] = Array.isArray(rawKatalog)
    ? rawKatalog
    : rawKatalog?.items || [];

  const categories = ['Semua', 'Roti', 'Bolu', 'Kue Kering', 'Bolen', 'Lainnya'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Banner Lavender Kecil */}
      <div className="rounded-3xl bg-bakery-pattern border border-tertiary-dark p-6 sm:p-10 text-center space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-primary text-xs font-bold shadow-sm">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>Katalog Produk Asli & Fresh</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black italic text-primary">
          Menu Roti & Kue Pilihan
        </h1>
        <p className="text-sm text-neutral-muted max-w-xl mx-auto">
          Pilih aneka roti lezat favorit Anda. Data stok dan harga diperbarui secara langsung.
        </p>
      </div>

      {/* Search & Category Filter */}
      <div className="space-y-4">
        {/* Search Bar Pil */}
        <div className="relative max-w-xl mx-auto">
          <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-neutral-muted" />
          <input
            type="text"
            placeholder="Cari nama roti, bolu, atau rasa..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-full bg-white border border-tertiary-dark focus:outline-none focus:ring-2 focus:ring-primary text-sm shadow-sm"
          />
        </div>

        {/* Category Chips */}
        <div className="flex items-center justify-center gap-2 overflow-x-auto py-2 px-2 scrollbar-none">
          {categories.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-5 py-2 rounded-full text-xs sm:text-sm font-bold transition-all shrink-0 ${
                  isActive
                    ? 'bg-primary text-white shadow-sm scale-105'
                    : 'bg-tertiary text-neutral hover:bg-tertiary-dark'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid Produk */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div
              key={n}
              className="rounded-3xl bg-tertiary/60 animate-pulse aspect-[3/4] border border-tertiary-dark"
            />
          ))}
        </div>
      ) : error ? (
        <div className="text-center py-16 rounded-3xl bg-rose-50 border border-rose-200 p-8">
          <span className="text-4xl block mb-3">⚠️</span>
          <h3 className="font-bold text-rose-800 text-lg">Gagal Memuat Produk</h3>
          <p className="text-xs text-rose-600 mt-1">
            Gagal terhubung ke server. Silakan muat ulang halaman beberapa saat lagi.
          </p>
        </div>
      ) : produkList && produkList.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {produkList.map((produk) => (
            <ProductCard key={produk.idProduk} produk={produk} showStockCount={true} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 rounded-3xl bg-tertiary border border-tertiary-dark p-8">
          <span className="text-5xl block mb-3">🍞</span>
          <h3 className="font-bold text-primary text-lg">Produk Tidak Ditemukan</h3>
          <p className="text-sm text-neutral-muted mt-1 max-w-sm mx-auto">
            Tidak ada produk yang cocok dengan pencarian &quot;{searchQuery}&quot; atau kategori yang dipilih.
          </p>
        </div>
      )}
    </div>
  );
}