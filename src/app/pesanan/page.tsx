'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import useSWR from 'swr';
import { ShoppingBag, Clock, Truck, Store, ArrowRight, PackageCheck } from 'lucide-react';
import { fetcher } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';
import { formatRupiah, formatTanggal, isPembayaranTunai } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export default function RiwayatPesananSayaPage() {
  const router = useRouter();
  const { user, hasHydrated } = useAuthStore();

  useEffect(() => {
    if (hasHydrated && !user) {
      router.replace('/login?redirect=/pesanan');
    }
  }, [hasHydrated, user, router]);

  const { data: pesananList, isLoading, error } = useSWR<any[]>(
    user ? '/api/pesanan' : null,
    fetcher,
    { refreshInterval: 10000 }
  );

  if (!hasHydrated || !user) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-bold text-neutral-muted">Memeriksa sesi login...</span>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black italic text-primary">Pesanan Saya</h1>
          <p className="text-xs text-neutral-muted">
            Riwayat dan pantauan status pemesanan atas nama{' '}
            <strong className="text-primary">{user.namaLengkap || user.username}</strong>.
          </p>
        </div>
        <Link href="/katalog">
          <Button variant="primary" size="sm" className="gap-1.5">
            <ShoppingBag className="w-4 h-4" />
            <span>Pesan Lagi</span>
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-32 rounded-3xl bg-tertiary/60 animate-pulse border border-tertiary-dark" />
          ))}
        </div>
      ) : error ? (
        <div className="p-8 rounded-3xl bg-rose-50 border border-rose-200 text-rose-700 text-center text-sm">
          {error.message || 'Gagal memuat riwayat pesanan.'}
        </div>
      ) : !pesananList || pesananList.length === 0 ? (
        <div className="p-12 rounded-3xl bg-tertiary border border-tertiary-dark text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-white flex items-center justify-center text-3xl shadow-sm">
            🧁
          </div>
          <h2 className="text-xl font-bold text-primary">Belum Ada Riwayat Pesanan</h2>
          <p className="text-xs text-neutral-muted max-w-sm mx-auto">
            Pesanan yang Anda buat melalui keranjang belanja akan tercatat otomatis di sini.
          </p>
          <Link href="/katalog">
            <Button variant="primary" size="md">
              Jelajahi Katalog
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {pesananList.map((p) => {
            const isSelesai = p.status === 'Selesai' || p.status === 'Diproses';
            const isGagal = p.status === 'Kedaluwarsa' || p.status === 'Dibatalkan';
            const isTunai = isPembayaranTunai(p.metodePembayaran);
            return (
              <div
                key={p.idPesanan}
                className="p-5 sm:p-6 rounded-3xl bg-white border border-tertiary-dark shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-tertiary-dark">
                  <div className="space-y-0.5">
                    <span className="text-sm font-black text-primary">
                      #{p.kodePesanan || p.nomorPesanan}
                    </span>
                    <div className="flex items-center gap-2 text-[11px] text-neutral-muted">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{formatTanggal(p.tanggalPesanan)}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        {p.jenisPesanan === 'Kirim' ? (
                          <Truck className="w-3.5 h-3.5 text-primary" />
                        ) : (
                          <Store className="w-3.5 h-3.5 text-primary" />
                        )}
                        {p.jenisPesanan}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={isSelesai ? 'success' : isGagal ? 'danger' : 'warning'}>
                      {p.status || 'Baru'}
                    </Badge>
                    {isTunai ? (
                      <Badge variant="lavender">Tunai</Badge>
                    ) : p.buktiPembayaran ? (
                      <Badge variant="success">Bukti Bayar Ada</Badge>
                    ) : (
                      !isGagal && <Badge variant="warning">Belum Upload Bukti</Badge>
                    )}
                    {p.statusPengiriman && (
                      <Badge variant="lavender">Pengiriman: {p.statusPengiriman}</Badge>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  {p.items?.map((item: any, idx: number) => (
                    <div key={idx} className="flex justify-between text-neutral">
                      <span>
                        {item.namaProduk}{' '}
                        <span className="text-neutral-muted">× {item.kuantitas}</span>
                      </span>
                      <span className="font-semibold">{formatRupiah(item.subtotal)}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-tertiary-dark flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] text-neutral-muted block">Estimasi Total</span>
                    <span className="text-lg font-black text-primary">
                      {formatRupiah(p.totalPesanan)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {p.nomorResi && (
                      <Link href={`/lacak?resi=${encodeURIComponent(p.nomorResi)}`}>
                        <Button variant="outline" size="sm" className="gap-1.5">
                          <PackageCheck className="w-4 h-4" />
                          <span>Lacak ({p.nomorResi})</span>
                        </Button>
                      </Link>
                    )}
                    <Link href={`/pesanan/${p.idPesanan}`}>
                      <Button variant="primary" size="sm" className="gap-1.5">
                        <span>
                          {isTunai
                            ? 'Detail & WhatsApp'
                            : p.buktiPembayaran
                            ? 'Detail & Bukti Bayar'
                            : 'Upload Bukti & Detail'}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
