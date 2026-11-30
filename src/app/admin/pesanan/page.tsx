'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import { ShoppingBag, ArrowRight, MessageCircle, Clock, Search, Store, Truck } from 'lucide-react';
import { fetcher } from '@/lib/api';
import { formatRupiah, formatTanggal } from '@/lib/utils';
import { Button } from '@/components/ui/Button';

export default function PesananMasukAdminPage() {
  const [search, setSearch] = useState('');
  const [filterMetode, setFilterMetode] = useState('Semua');
  const [statusTab, setStatusTab] = useState<'Baru' | 'Semua'>('Baru');

  const apiUrl = statusTab === 'Baru' ? '/api/admin/pesanan?status=Baru' : '/api/admin/pesanan?status=all';
  const { data: pesananList, isLoading, mutate } = useSWR<any[]>(apiUrl, fetcher, {
    refreshInterval: 5000,
    keepPreviousData: true,
  });

  const filtered = pesananList
    ? pesananList.filter((p: any) => {
      if (statusTab === 'Baru' && p.status !== 'Baru') return false;
      const noPesanan = (p.nomorPesanan || p.kodePesanan || '').toLowerCase();
      const nama = (p.namaPelanggan || p.pelanggan || p.namaPenerima || '').toLowerCase();
      const matchSearch =
        !search ||
        noPesanan.includes(search.toLowerCase()) ||
        nama.includes(search.toLowerCase());
      const metode = p.jenisPesanan || (p.alamat || p.biayaPengiriman > 0 ? 'Kirim' : 'Ambil di toko');
      const matchMetode = filterMetode === 'Semua' || metode === filterMetode;
      return matchSearch && matchMetode;
    })
    : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black italic text-primary">
            {statusTab === 'Baru' ? 'Pesanan Masuk (Baru)' : 'Daftar Seluruh Pesanan'}
          </h1>
          <p className="text-xs text-neutral-muted">
            {statusTab === 'Baru'
              ? 'Daftar pesanan baru dari pelanggan yang menunggu untuk diproses di kasir.'
              : 'Semua riwayat pesanan pelanggan dari katalog (baru, diproses, selesai).'}
          </p>
        </div>

        <Link href="/admin/kasir">
          <Button variant="primary" size="md" className="gap-2 shadow-sm">
            <span>Buka Kasir POS</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-3xl bg-white border border-tertiary-dark">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
          <input
            type="text"
            placeholder="Cari no pesanan / pelanggan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-full border border-tertiary-dark text-xs focus:ring-1 focus:ring-primary focus:outline-hidden"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Tab Filter Status */}
          <div className="flex items-center gap-1 bg-tertiary/60 p-1 rounded-full border border-tertiary-dark text-xs">
            <button
              type="button"
              onClick={() => setStatusTab('Baru')}
              className={`px-3 py-1.5 rounded-full font-bold transition-all ${
                statusTab === 'Baru'
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-neutral hover:text-primary'
              }`}
            >
              Pesanan Baru
            </button>
            <button
              type="button"
              onClick={() => setStatusTab('Semua')}
              className={`px-3 py-1.5 rounded-full font-bold transition-all ${
                statusTab === 'Semua'
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-neutral hover:text-primary'
              }`}
            >
              Semua Riwayat
            </button>
          </div>

          {/* Filter Metode Serah */}
          <div className="flex items-center gap-1">
            {['Semua', 'Ambil di toko', 'Kirim'].map((m) => (
              <button
                key={m}
                onClick={() => setFilterMetode(m)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${filterMetode === m
                  ? 'bg-primary text-white'
                  : 'bg-tertiary text-neutral hover:bg-tertiary-dark'
                  }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tabel Pesanan Masuk sesuai PRD SCR-13 */}
      <div className="bg-white rounded-3xl border border-tertiary-dark shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-tertiary border-b border-tertiary-dark text-primary uppercase tracking-wider font-bold">
              <tr>
                <th className="py-4 px-6">No. Pesanan & Waktu</th>
                <th className="py-4 px-4">Ringkasan Item</th>
                <th className="py-4 px-4">Metode Serah</th>
                <th className="py-4 px-4">Estimasi Total</th>
                <th className="py-4 px-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-tertiary-dark">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-neutral-muted">
                    Memuat pesanan masuk...
                  </td>
                </tr>
              ) : filtered.length > 0 ? (
                filtered.map((p: any) => (
                  <tr key={p.idPesanan} className="hover:bg-tertiary/20 transition-colors">
                    <td className="py-4 px-6">
                      <span className="font-black italic text-primary text-sm block">
                        {p.nomorPesanan}
                      </span>
                      <span className="text-[11px] text-neutral-muted flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" />
                        {formatTanggal(p.tanggalPesanan)}
                      </span>
                    </td>

                    <td className="py-4 px-4">
                      <div className="space-y-1">
                        {p.items?.map((item: any, idx: number) => (
                          <div key={idx} className="text-neutral">
                            {item.namaProduk} <span className="font-bold">├ù {item.kuantitas}</span>
                          </div>
                        ))}
                        {p.catatan && (
                          <div className="text-[10px] text-neutral-muted italic">
                            Catatan: &quot;{p.catatan}&quot;
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${p.jenisPesanan === 'Kirim'
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                      >
                        {p.jenisPesanan === 'Kirim' ? (
                          <Truck className="w-3.5 h-3.5" />
                        ) : (
                          <Store className="w-3.5 h-3.5" />
                        )}
                        <span>{p.jenisPesanan}</span>
                      </span>
                    </td>

                    <td className="py-4 px-4">
                      <div className="flex flex-col gap-1">
                        <span className="font-black text-neutral text-sm">
                          {formatRupiah(p.totalEstimasi)}
                        </span>
                        {p.status && (
                          <span
                            className={`inline-block w-fit px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              p.status === 'Baru'
                                ? 'bg-amber-50 text-amber-700 border-amber-300'
                                : p.status === 'Selesai'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                                : 'bg-blue-50 text-blue-700 border-blue-300'
                            }`}
                          >
                            {p.status}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Tombol Hubungi WhatsApp */}
                        {p.telepon && (
                          <a
                            href={`https://wa.me/${p.telepon.replace(/^0/, '62')}?text=Halo%20${encodeURIComponent(
                              p.namaPelanggan || 'Pelanggan'
                            )},%20kami%20dari%20Toko%20Roti%20Sahabat%20ingin%20mengonfirmasi%20pesanan%20${p.nomorPesanan
                              }`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2 rounded-xl text-emerald-600 hover:bg-emerald-50 transition-colors"
                            title="Hubungi Pelanggan via WhatsApp"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        )}

                        {/* Tombol Proses ke Kasir */}
                        {p.status === 'Baru' ? (
                          <Link href={`/admin/kasir?idPesanan=${p.idPesanan}`}>
                            <Button variant="primary" size="sm" className="text-xs gap-1.5">
                              <span>Proses di Kasir</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Button>
                          </Link>
                        ) : (
                          <span className="text-xs font-semibold text-neutral-muted px-2 py-1 bg-tertiary/50 rounded-xl">
                            Sudah Diproses
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-neutral-muted italic">
                    Tidak ada pesanan baru yang menunggu saat ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}