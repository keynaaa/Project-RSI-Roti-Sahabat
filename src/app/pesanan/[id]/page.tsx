'use client';

import React, { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import useSWR from 'swr';
import { CheckCircle2, MessageCircle, ArrowLeft, Store, Truck, Clock } from 'lucide-react';
import { fetcher } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';
import { formatRupiah, formatTanggal } from '@/lib/utils';
import { Button } from '@/components/ui/Button';

export default function PesananSuksesPage() {
  const params = useParams();
  const router = useRouter();
  const idPesanan = params?.id;
  const { user, hasHydrated } = useAuthStore();

  useEffect(() => {
    if (hasHydrated && !user) {
      router.replace(`/login?redirect=${encodeURIComponent(`/pesanan/${idPesanan}`)}`);
    }
  }, [hasHydrated, user, router, idPesanan]);

  const { data: pesanan, isLoading, error } = useSWR<any>(
    idPesanan && user ? `/api/pesanan/${idPesanan}` : null,
    fetcher
  );

  if (!hasHydrated || !user || isLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center animate-pulse space-y-4">
        <div className="w-16 h-16 bg-tertiary rounded-full mx-auto" />
        <div className="h-6 bg-tertiary rounded w-1/2 mx-auto" />
        <div className="h-24 bg-tertiary rounded-2xl w-full" />
      </div>
    );
  }

  if (error || !pesanan) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <span className="text-4xl block">⚠️</span>
        <h2 className="text-2xl font-bold text-primary">
          {error?.status === 403 ? 'Akses Pesanan Ditolak' : 'Data Pesanan Tidak Ditemukan'}
        </h2>
        <p className="text-xs text-neutral-muted">
          {error?.message || 'Pesanan tidak tersedia atau bukan milik akun Anda.'}
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/pesanan">
            <Button variant="outline">Pesanan Saya</Button>
          </Link>
          <Link href="/katalog">
            <Button variant="primary">Kembali ke Katalog</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Kartu Lavender di Tengah sesuai PRD SCR-12 */}
      <div className="p-8 sm:p-12 rounded-3xl bg-tertiary border border-tertiary-dark shadow-sm text-center space-y-6">
        <div className="w-20 h-20 mx-auto rounded-full bg-white flex items-center justify-center text-primary shadow-sm">
          <CheckCircle2 className="w-12 h-12 text-primary" />
        </div>

        <div className="space-y-1">
          <span className="text-xs font-black uppercase tracking-wider text-neutral-muted">
            Status: {pesanan.status || 'Baru'}{' '}
            {pesanan.status === 'Baru'
              ? '(Menunggu Konfirmasi — Stok ditahan 1 jam)'
              : pesanan.status === 'Kedaluwarsa'
              ? '(Melewati batas konfirmasi 1 jam — Stok dikembalikan)'
              : ''}
          </span>
          <h1 className="text-3xl sm:text-4xl font-black italic text-primary">
            Pesanan Berhasil Dibuat!
          </h1>
          <p className="text-sm text-neutral-muted">
            Nomor Pesanan:{' '}
            <strong className="text-primary font-black">
              {pesanan.nomorPesanan || pesanan.kodePesanan}
            </strong>
          </p>
        </div>

        {/* Ringkasan Item */}
        <div className="p-6 rounded-2xl bg-white border border-tertiary-dark text-left space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-tertiary-dark text-xs text-neutral-muted">
            <span>Metode: {pesanan.jenisPesanan || (pesanan.alamat ? 'Kirim' : 'Ambil di toko')}</span>
            <span>{formatTanggal(pesanan.tanggalPesanan || pesanan.tanggal)}</span>
          </div>

          <div className="space-y-2">
            {pesanan.items?.map((item: any, idx: number) => (
              <div key={idx} className="flex justify-between text-sm py-1">
                <span className="text-neutral">
                  {item.namaProduk}{' '}
                  <span className="text-neutral-muted text-xs">
                    × {item.kuantitas || item.jumlah}
                  </span>
                </span>
                <span className="font-bold text-neutral">
                  {formatRupiah(item.subtotal || (item.harga || item.hargaSatuan) * (item.kuantitas || item.jumlah))}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-tertiary-dark flex justify-between items-center">
            <span className="font-bold text-neutral">Estimasi Total:</span>
            <span className="text-xl font-black text-primary">
              {formatRupiah(pesanan.totalEstimasi || pesanan.totalPesanan)}
            </span>
          </div>
        </div>

        {/* Catatan Pembayaran di Luar Sistem */}
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs text-left space-y-1">
          <p className="font-bold">Informasi Pembayaran:</p>
          <p>
            Total di atas adalah estimasi. Pembayaran dilakukan di luar sistem secara langsung di
            toko atau via transfer saat dikonfirmasi oleh toko melalui WhatsApp.
          </p>
          {pesanan.jenisPesanan === 'Kirim' && (
            <p className="font-medium text-amber-900">
              * Ongkos kirim kurir akan dikonfirmasi toko lewat WhatsApp.
            </p>
          )}
        </div>

        {/* Tombol Hijau WhatsApp sesuai PRD Secondary #25D366 */}
        <div className="space-y-3 pt-2">
          {(() => {
            const barisItem = (pesanan.items || [])
              .map(
                (it: any, idx: number) =>
                  `${idx + 1}. ${it.namaProduk || it.nama} x${it.kuantitas || it.jumlah} = Rp ${(
                    Number(it.subtotal || (it.harga || it.hargaSatuan) * (it.kuantitas || it.jumlah)) || 0
                  ).toLocaleString('id-ID')}`
              )
              .join('\n');
            const pesanWa =
              `Halo Roti Sahabat, saya ingin memesan (No. Pesanan #${pesanan.nomorPesanan || pesanan.kodePesanan}):\n` +
              (barisItem ? `${barisItem}\n` : '') +
              `Estimasi total: Rp ${Number(pesanan.totalEstimasi || pesanan.totalPesanan || 0).toLocaleString('id-ID')}\n` +
              `Mohon konfirmasi ketersediaan dan pembayaran. Terima kasih.`;
            const waTargetUrl =
              pesanan.whatsappUrl ||
              pesanan.waUrl ||
              `https://wa.me/6285799402313?text=${encodeURIComponent(pesanWa)}`;

            return (
              <a href={waTargetUrl} target="_blank" rel="noreferrer" className="block">
                <Button
                  variant="secondary"
                  size="lg"
                  className="w-full text-neutral font-black text-base gap-2 shadow-md hover:scale-[1.01]"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>Kirim Pesanan via WhatsApp Toko</span>
                </Button>
              </a>
            );
          })()}

          <div className="flex flex-wrap gap-3">
            <Link href="/pesanan" className="flex-1">
              <Button variant="outline" size="md" className="w-full">
                Lihat Riwayat Pesanan Saya
              </Button>
            </Link>
            <Link href="/katalog" className="flex-1">
              <Button variant="ghost" size="md" className="w-full text-neutral hover:text-primary">
                <ArrowLeft className="w-4 h-4 mr-1.5" />
                <span>Kembali Belanja</span>
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}