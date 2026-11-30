'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { TrendingUp, ShoppingBag, Calendar, AlertCircle, RotateCw, Receipt } from 'lucide-react';
import { fetcher } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';
import { formatRupiah, formatHanyaTanggal, formatTanggal } from '@/lib/utils';
import { Button } from '@/components/ui/Button';

export default function LaporanPenjualanPage() {
  const { user } = useAuthStore();

  const [periodeCepat, setPeriodeCepat] = useState<string>('bulanan');
  const [tanggalAwal, setTanggalAwal] = useState('');
  const [tanggalAkhir, setTanggalAkhir] = useState('');

  let apiUrl = `/api/admin/laporan?periode=${periodeCepat}`;
  if (tanggalAwal) {
    const akhirParam = tanggalAkhir || tanggalAwal;
    apiUrl = `/api/admin/laporan?awal=${tanggalAwal}&akhir=${akhirParam}`;
  }

  const isOwnerUser = user?.peran === 'Owner' || user?.peran === 'Super Admin';

  const { data: laporan, isLoading, isValidating, error, mutate } = useSWR<any>(
    isOwnerUser ? apiUrl : null,
    fetcher,
    {
      keepPreviousData: true,
      revalidateOnFocus: true,
    }
  );

  if (user && !isOwnerUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <span className="text-5xl block">≡ƒöÆ</span>
        <h2 className="text-2xl font-bold text-primary">Akses Ditolak (Owner Saja)</h2>
        <p className="text-xs text-neutral-muted">
          Halaman laporan keuangan dan omzet hanya dapat diakses oleh akun dengan peran Owner.
        </p>
      </div>
    );
  }

  // Siapkan data grafik Recharts
  const chartData = laporan?.rincianProduk
    ? laporan.rincianProduk.slice(0, 7).map((p: any) => ({
        nama: p.namaProduk?.length > 12 ? p.namaProduk.slice(0, 12) + '...' : (p.namaProduk || 'Produk'),
        penjualan: Number(p.totalOmzet ?? p.totalPenjualan ?? 0),
      }))
    : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-black italic text-primary">Laporan Penjualan (Owner)</h1>
        <p className="text-xs text-neutral-muted">
          Rekapitulasi total penjualan, jumlah transaksi, dan rincian produk terlaris.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error.message || 'Gagal memuat laporan penjualan'}</span>
        </div>
      )}

      {/* Baris Filter Rentang Tanggal Sesuai PRD SCR-10 */}
      <div className="p-6 rounded-3xl bg-white border border-tertiary-dark shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Pilihan Cepat Segmented */}
          <div className="flex flex-wrap items-center gap-1.5 bg-tertiary/60 p-1 rounded-full border border-tertiary-dark text-xs">
            {[
              { id: 'harian', label: 'Harian (Hari Ini)' },
              { id: 'bulanan', label: 'Bulanan (Bulan Ini)' },
              { id: 'tahunan', label: 'Tahunan' },
              { id: 'semua', label: 'Seluruh Periode' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPeriodeCepat(p.id);
                  setTanggalAwal('');
                  setTanggalAkhir('');
                }}
                className={`px-3.5 py-1.5 rounded-full font-bold transition-all ${
                  periodeCepat === p.id && !tanggalAwal
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-neutral hover:text-primary'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Filter Tanggal Kustom & Tombol Segarkan */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-neutral-muted">Pilih Tanggal / Rentang:</span>
            <input
              type="date"
              value={tanggalAwal}
              onChange={(e) => setTanggalAwal(e.target.value)}
              className="px-3 py-1.5 rounded-full border border-tertiary-dark bg-white focus:outline-hidden focus:ring-1 focus:ring-primary"
            />
            <span className="text-neutral-muted">s/d</span>
            <input
              type="date"
              value={tanggalAkhir}
              onChange={(e) => setTanggalAkhir(e.target.value)}
              placeholder="Sama (1 hari)"
              className="px-3 py-1.5 rounded-full border border-tertiary-dark bg-white focus:outline-hidden focus:ring-1 focus:ring-primary"
            />
            {tanggalAwal && (
              <button
                type="button"
                onClick={() => {
                  setTanggalAwal('');
                  setTanggalAkhir('');
                }}
                className="px-2.5 py-1 text-xs text-rose-600 hover:bg-rose-50 rounded-full font-bold transition-colors"
                title="Hapus filter rentang"
              >
                Reset
              </button>
            )}

            <button
              type="button"
              onClick={() => mutate()}
              disabled={isValidating}
              className="ml-1 p-2 rounded-full border border-tertiary-dark hover:bg-tertiary text-neutral hover:text-primary transition-colors flex items-center gap-1.5 font-semibold"
              title="Segarkan data omzet"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isValidating ? 'animate-spin text-primary' : ''}`} />
              <span className="hidden sm:inline">Segarkan</span>
            </button>
          </div>
        </div>

        {/* Informasi Status Filter yang Aktif */}
        <div className="text-[11px] text-neutral-muted flex items-center gap-1.5 pt-1 border-t border-tertiary-dark">
          <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
          <span>
            Menampilkan data omzet:{' '}
            <strong className="text-primary font-bold">
              {tanggalAwal
                ? `Tanggal ${formatHanyaTanggal(tanggalAwal)} ${
                    tanggalAkhir && tanggalAkhir !== tanggalAwal
                      ? `s/d ${formatHanyaTanggal(tanggalAkhir)}`
                      : '(1 Hari Penuh)'
                  }`
                : periodeCepat === 'harian'
                ? 'Harian (Hari Ini)'
                : periodeCepat === 'bulanan'
                ? 'Bulanan (Bulan Ini)'
                : periodeCepat === 'tahunan'
                ? 'Tahunan (Tahun Berjalan)'
                : 'Seluruh Periode Penjualan'}
            </strong>
          </span>
        </div>
      </div>

      {/* 2 Kartu Ringkasan Sesuai PRD SCR-10 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="p-8 rounded-3xl bg-primary text-white shadow-md flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-tertiary">
              Total Penjualan Bersih
            </span>
            <span className="text-3xl sm:text-4xl font-black italic block mt-1">
              {isLoading ? '...' : formatRupiah(laporan?.totalPenjualan || 0)}
            </span>
            <span className="text-xs text-tertiary/80 block mt-1">
              Hanya mencakup transaksi Lunas
            </span>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center text-3xl">
            ≡ƒÆ░
          </div>
        </div>

        <div className="p-8 rounded-3xl bg-white border border-tertiary-dark shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-muted">
              Jumlah Transaksi
            </span>
            <span className="text-3xl sm:text-4xl font-black italic text-neutral block mt-1">
              {isLoading ? '...' : laporan?.jumlahTransaksi || 0}
            </span>
            <span className="text-xs text-neutral-muted block mt-1">Struk berhasil tercatat</span>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-tertiary text-primary flex items-center justify-center text-3xl">
            ≡ƒº╛
          </div>
        </div>
      </div>

      {/* Grafik Batang Recharts (Opsional PRD Bagian 10) */}
      {chartData.length > 0 && (
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-tertiary-dark shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            <h3 className="font-black italic text-lg text-primary">
              Grafik Omzet Produk Teratas (Rp)
            </h3>
          </div>

          <div className="w-full h-64 sm:h-80 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1E5F5" />
                <XAxis dataKey="nama" stroke="#6E5D73" fontSize={11} />
                <YAxis
                  stroke="#6E5D73"
                  fontSize={11}
                  tickFormatter={(val) => `Rp ${val / 1000}k`}
                />
                <Tooltip
                  formatter={(val: any) => [formatRupiah(Number(val)), 'Total Omzet']}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    borderColor: '#E2CEEA',
                  }}
                />
                <Bar dataKey="penjualan" fill="#6B2868" radius={[12, 12, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Tabel Rincian Penjualan per Produk sesuai PRD SCR-10 */}
      <div className="space-y-4">
        <h3 className="text-lg font-black italic text-primary">
          Rincian Penjualan per Produk
        </h3>

        <div className="bg-white rounded-3xl border border-tertiary-dark shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-tertiary border-b border-tertiary-dark text-primary uppercase tracking-wider font-bold">
                <tr>
                  <th className="py-4 px-6">Nama Produk</th>
                  <th className="py-4 px-4 text-center">Kuantitas Terjual</th>
                  <th className="py-4 px-6 text-right">Total Omzet Penjualan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tertiary-dark">
                {isLoading ? (
                  <tr>
                    <td colSpan={3} className="py-12 text-center text-neutral-muted">
                      Memuat rincian laporan...
                    </td>
                  </tr>
                ) : laporan?.rincianProduk && laporan.rincianProduk.length > 0 ? (
                  laporan.rincianProduk.map((item: any, idx: number) => {
                    const kuantitas = Number(item.totalKuantitas ?? item.jumlahTerjual ?? 0);
                    const omzet = Number(item.totalOmzet ?? item.totalPenjualan ?? 0);
                    return (
                      <tr key={idx} className="hover:bg-tertiary/20">
                        <td className="py-3 px-6 font-bold text-neutral text-sm">
                          {item.namaProduk}
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-neutral">
                          {kuantitas} buah
                        </td>
                        <td className="py-3 px-6 text-right font-black text-primary text-sm">
                          {formatRupiah(omzet)}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={3} className="py-12 text-center text-neutral-muted italic">
                      Tidak ada transaksi pada periode ini (Total: Rp 0).
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Tabel Daftar Transaksi Penjualan yang Termasuk dalam Laporan Ini */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Receipt className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-black italic text-primary">
            Daftar Transaksi Kasir pada Periode Ini ({laporan?.daftarTransaksi?.length || 0} Struk)
          </h3>
        </div>

        <div className="bg-white rounded-3xl border border-tertiary-dark shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-tertiary border-b border-tertiary-dark text-primary uppercase tracking-wider font-bold">
                <tr>
                  <th className="py-4 px-6">Kode & Waktu</th>
                  <th className="py-4 px-4">Kasir</th>
                  <th className="py-4 px-4">Subtotal</th>
                  <th className="py-4 px-4">Diskon</th>
                  <th className="py-4 px-6 text-right">Total Transaksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tertiary-dark">
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-neutral-muted">
                      Memuat daftar transaksi...
                    </td>
                  </tr>
                ) : laporan?.daftarTransaksi && laporan.daftarTransaksi.length > 0 ? (
                  laporan.daftarTransaksi.map((trx: any) => (
                    <tr key={trx.idPenjualan} className="hover:bg-tertiary/20">
                      <td className="py-3 px-6">
                        <span className="font-bold text-neutral text-sm block">
                          {trx.kodePenjualan}
                        </span>
                        <span className="text-[11px] text-neutral-muted">
                          {formatTanggal(trx.tanggal)}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-medium text-neutral">
                        {trx.kasir || 'Kasir'}
                      </td>
                      <td className="py-3 px-4 text-neutral font-semibold">
                        {formatRupiah(trx.subtotal || 0)}
                      </td>
                      <td className="py-3 px-4 text-rose-600 font-semibold">
                        {trx.diskon ? `- ${formatRupiah(trx.diskon)}` : '-'}
                      </td>
                      <td className="py-3 px-6 text-right font-black text-primary text-sm">
                        {formatRupiah(trx.totalPenjualan || 0)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-neutral-muted italic">
                      Tidak ada riwayat transaksi pada filter periode ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}