'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ShoppingBag, Check } from 'lucide-react';
import { ProdukItem } from '@/types';
import { formatRupiah } from '@/lib/utils';
import { useCartStore } from '@/store/useCartStore';
import { useAuthStore } from '@/store/useAuthStore';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface ProductCardProps {
  produk: ProdukItem;
  showStockCount?: boolean;
}

export function ProductCard({ produk, showStockCount = false }: ProductCardProps) {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const tambahItem = useCartStore((state) => state.tambahItem);
  const [added, setAdded] = useState(false);

  const isHabis = produk.stok <= 0;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isHabis) return;

    if (!user) {
      const target =
        typeof window !== 'undefined'
          ? window.location.pathname + window.location.search
          : '/katalog';
      router.push(`/login?redirect=${encodeURIComponent(target)}`);
      return;
    }

    const stokSaatIni = Math.max(0, Number(produk.stok ?? 0));
    const sukses = tambahItem({
      idProduk: produk.idProduk,
      idVarian: Number(produk.idVarian || produk.idProduk),
      namaProduk: String(produk.namaProduk),
      harga: Number(produk.harga),
      stokTersedia: stokSaatIni,
      foto: produk.foto,
    });

    if (sukses) {
      setAdded(true);
      setTimeout(() => setAdded(false), 1500);
    } else if (stokSaatIni <= 0) {
      alert(`Stok produk ${produk.namaProduk} sedang habis!`);
    } else {
      alert(`Stok ${produk.namaProduk} di toko saat ini hanya tersedia ${stokSaatIni} buah.`);
    }
  };

  return (
    <div className="group rounded-3xl bg-white border border-tertiary-dark overflow-hidden hover:shadow-lg transition-all duration-300 flex flex-col justify-between">
      <Link href={`/produk/${produk.idProduk}`} className="block relative">
        {/* Gambar Produk */}
        <div className="relative aspect-[4/3] w-full min-h-[170px] bg-tertiary/40 overflow-hidden">
          {produk.foto ? (
            <Image
              src={produk.foto}
              alt={String(produk.namaProduk)}
              fill
              unoptimized
              className="object-cover group-hover:scale-105 transition-transform duration-300"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            />
          ) : (
            <div className="w-full h-full min-h-[170px] flex items-center justify-center text-4xl bg-tertiary text-primary/30">
              🍞
            </div>
          )}

          {/* Badge Kategori & Terjual */}
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 items-center max-w-[85%]">
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/90 text-primary backdrop-blur-sm shadow-sm">
              {produk.kategori || 'Roti'}
            </span>
            {produk.totalTerjual !== undefined && produk.totalTerjual > 0 && (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500 text-white shadow-sm flex items-center gap-1">
                🔥 {produk.totalTerjual} Terjual
              </span>
            )}
          </div>

          {/* Badge Stok Habis */}
          {isHabis && (
            <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center">
              <span className="px-3 py-1 rounded-full text-xs font-black bg-rose-600 text-white shadow-md">
                Stok Habis
              </span>
            </div>
          )}
        </div>

        {/* Konten Produk */}
        <div className="p-4 flex-1">
          <h3 className="font-bold text-primary italic text-base sm:text-lg line-clamp-1 group-hover:underline">
            {produk.namaProduk}
          </h3>

          <div className="mt-2 flex items-center justify-between">
            <span className="text-base sm:text-lg font-black text-neutral">
              {formatRupiah(produk.harga)}
            </span>
            <span
              className={`text-xs font-semibold ${
                isHabis ? 'text-rose-500' : 'text-emerald-600'
              }`}
            >
              {isHabis
                ? 'Habis'
                : showStockCount
                ? `Tersedia (${produk.stok})`
                : 'Tersedia'}
            </span>
          </div>
        </div>
      </Link>

      {/* Tombol Aksi */}
      <div className="px-4 pb-4 pt-1">
        <Button
          variant={added ? 'secondary' : isHabis ? 'ghost' : 'primary'}
          size="sm"
          className="w-full gap-1.5"
          disabled={isHabis}
          onClick={handleAddToCart}
        >
          {added ? (
            <>
              <Check className="w-4 h-4 text-neutral" />
              <span className="text-neutral font-bold">Ditambahkan</span>
            </>
          ) : isHabis ? (
            <span>Stok Habis</span>
          ) : (
            <>
              <ShoppingBag className="w-4 h-4" />
              <span>Tambah</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
}