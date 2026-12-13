'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import useSWR from 'swr';
import { ShoppingBag, ArrowLeft, Minus, Plus, Check, ShieldCheck } from 'lucide-react';
import { fetcher } from '@/lib/api';
import { formatRupiah } from '@/lib/utils';
import { ProdukItem } from '@/types';
import { useCartStore } from '@/store/useCartStore';
import { useAuthStore } from '@/store/useAuthStore';
import { ProductCard } from '@/components/katalog/ProductCard';
import { Button } from '@/components/ui/Button';

export default function DetailProdukPage() {
  const params = useParams();
  const router = useRouter();
  const idProduk = params?.id;
  const user = useAuthStore((state) => state.user);

  const { data: produk, isLoading, error } = useSWR<ProdukItem>(
    idProduk ? `/api/produk/${idProduk}` : null,
    fetcher,
    { refreshInterval: 5000, revalidateOnFocus: true }
  );

  const { data: rawRekomendasi } = useSWR<any>('/api/produk?limit=4', fetcher);
  const rekomendasi: ProdukItem[] = Array.isArray(rawRekomendasi)
    ? rawRekomendasi
    : rawRekomendasi?.items || [];

  const [qty, setQty] = useState(1);
  const [ditambahkan, setDitambahkan] = useState(false);
  const tambahItem = useCartStore((state) => state.tambahItem);

  useEffect(() => {
    if (produk && produk.stok > 0) {
      setQty((prev) => Math.min(prev, produk.stok));
    }
  }, [produk]);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-pulse">
          <div className="aspect-square bg-tertiary rounded-3xl" />
          <div className="space-y-4">
            <div className="h-8 bg-tertiary rounded-xl w-3/4" />
            <div className="h-6 bg-tertiary rounded-xl w-1/4" />
            <div className="h-24 bg-tertiary rounded-2xl w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !produk) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <span className="text-5xl block">⚠️</span>
        <h2 className="text-2xl font-bold text-primary">Produk Tidak Ditemukan</h2>
        <p className="text-sm text-neutral-muted">
          Produk yang Anda cari mungkin sudah tidak tersedia atau nonaktif.
        </p>
        <Link href="/katalog">
          <Button variant="primary">Kembali ke Katalog</Button>
        </Link>
      </div>
    );
  }

  const isHabis = produk.stok <= 0;

  const handleTambahKeranjang = () => {
    if (isHabis) return;
    if (!user) {
      router.push(`/login?redirect=${encodeURIComponent(`/produk/${idProduk}`)}`);
      return;
    }
    const stokSaatIni = Math.max(0, Number(produk.stok ?? 0));
    const sukses = tambahItem(
      {
        idProduk: produk.idProduk,
        idVarian: Number(produk.idVarian || produk.idProduk),
        namaProduk: String(produk.namaProduk),
        harga: Number(produk.harga),
        stokTersedia: stokSaatIni,
        foto: produk.foto,
      },
      qty
    );

    if (sukses) {
      setDitambahkan(true);
      setTimeout(() => setDitambahkan(false), 2000);
    } else if (stokSaatIni <= 0) {
      alert(`Stok produk ${produk.namaProduk} sedang habis!`);
    } else {
      alert(`Jumlah melebihi stok di toko saat ini (${stokSaatIni} buah). Periksa jumlah di keranjang Anda.`);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      {/* Tombol Kembali */}
      <Link
        href="/katalog"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-muted hover:text-primary transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali ke Katalog</span>
      </Link>

      {/* Grid 2 Kolom Detail Produk */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-start">
        {/* Kolom Kiri: Foto Besar */}
        <div className="relative aspect-[4/3] sm:aspect-square min-h-[260px] w-full rounded-3xl overflow-hidden bg-tertiary border border-tertiary-dark shadow-sm">
          {produk.foto ? (
            <Image
              src={produk.foto}
              alt={String(produk.namaProduk)}
              fill
              unoptimized
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 50vw"
              priority
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-7xl text-primary/30">
              🍞
            </div>
          )}
        </div>

        {/* Kolom Kanan: Detail Info */}
        <div className="space-y-6">
          <div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-tertiary text-primary">
              {produk.kategori || 'Roti'}
            </span>
            <h1 className="text-3xl sm:text-4xl font-black italic text-primary mt-2">
              {produk.namaProduk}
            </h1>
            <div className="mt-3 flex items-center gap-4">
              <span className="text-3xl font-black text-neutral">
                {formatRupiah(produk.harga)}
              </span>
              <span
                className={`text-sm font-bold px-3 py-1 rounded-full border ${
                  isHabis
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                {isHabis ? 'Stok Habis' : `Tersedia (${produk.stok} buah)`}
              </span>
            </div>
          </div>

          {/* Deskripsi */}
          <div className="border-t border-b border-tertiary-dark py-4">
            <h4 className="text-xs font-bold text-neutral-muted uppercase tracking-wider mb-2">
              Deskripsi Produk
            </h4>
            <p className="text-sm text-neutral/80 leading-relaxed">
              {produk.deskripsi ||
                'Roti lezat buatan Toko Roti Sahabat Kebumen dengan cita rasa istimewa dan tekstur yang lembut. Cocok dinikmati bersama teh atau kopi hangat.'}
            </p>
          </div>

          {/* Stepper Kuantitas & Tombol Tambah */}
          {!isHabis ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <span className="text-sm font-bold text-neutral">Jumlah:</span>
                <div className="flex items-center border border-tertiary-dark rounded-full bg-white p-1">
                  <button
                    onClick={() => setQty(Math.max(1, qty - 1))}
                    disabled={qty <= 1}
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-tertiary text-neutral disabled:opacity-30"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-12 text-center text-sm font-bold text-neutral">{qty}</span>
                  <button
                    onClick={() => setQty(Math.min(produk.stok, qty + 1))}
                    disabled={qty >= produk.stok}
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-tertiary text-neutral disabled:opacity-30"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <span className="text-xs text-neutral-muted">Maksimal {produk.stok} buah</span>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Button
                  variant={ditambahkan ? 'secondary' : 'primary'}
                  size="lg"
                  className="w-full sm:flex-1 gap-2"
                  onClick={handleTambahKeranjang}
                >
                  {ditambahkan ? (
                    <>
                      <Check className="w-5 h-5 text-neutral" />
                      <span className="text-neutral font-bold">Berhasil Ditambahkan!</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-5 h-5" />
                      <span>Tambah ke Keranjang</span>
                    </>
                  )}
                </Button>
                <Link href="/keranjang">
                  <Button variant="outline" size="lg" className="w-full sm:w-auto">
                    Lihat Keranjang
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold">
              Mohon maaf, saat ini stok produk ini sedang habis. Silakan periksa kembali nanti.
            </div>
          )}

          {/* Jaminan Kualitas */}
          <div className="flex items-center gap-2 text-xs text-neutral-muted pt-2">
            <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
            <span>Dijamin Fresh dipanggang setiap hari dengan bahan pilihan.</span>
          </div>
        </div>
      </div>

      {/* Rekomendasi Menu Lainnya */}
      {rekomendasi && rekomendasi.length > 0 && (
        <div className="border-t border-tertiary-dark pt-12 space-y-6">
          <h3 className="text-2xl font-black italic text-primary">Menu Pilihan Lainnya</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
            {rekomendasi
              .filter((p) => p.idProduk !== produk.idProduk)
              .slice(0, 4)
              .map((item) => (
                <ProductCard key={item.idProduk} produk={item} />
              ))}
          </div>
        </div>
      )}
    </div>
  );
}