'use client';

import React, { useState, useMemo, useEffect } from 'react';
import useSWR from 'swr';
import { Printer, Search, Eye, XCircle, RotateCw, Image as ImageIcon, ExternalLink } from 'lucide-react';
import { fetcher, apiRequest } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';
import { formatRupiah, formatTanggal, isPembayaranTunai } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { StickyErrorBanner } from '@/components/ui/StickyErrorBanner';
import { StrukTransaksi } from '@/components/kasir/StrukTransaksi';

export default function RiwayatTransaksiAdminPage() {
  const { user } = useAuthStore();
  const [filterTanggal, setFilterTanggal] = useState('');
  const [search, setSearch] = useState('');

  const [detailModal, setDetailModal] = useState<any>(null);
  const [batalModal, setBatalModal] = useState<any>(null);
  const [alasanBatal, setAlasanBatal] = useState('');
  const [loadingBatal, setLoadingBatal] = useState(false);
  const [errorPesan, setErrorPesan] = useState('');

  // Tanggal hari ini dalam format lokal YYYY-MM-DD
  const todayStr = useMemo(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, []);

  // Konversi filter tanggal lokal perangkat ke rentang waktu ISO yang tepat sesuai timezone
  let apiUrl = '/api/admin/transaksi';
  if (filterTanggal) {
    const [y, m, d] = filterTanggal.split('-').map(Number);
    if (y && m && d) {
      const awal = new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
      const akhir = new Date(y, m - 1, d, 23, 59, 59, 999).toISOString();
      apiUrl = `/api/admin/transaksi?awal=${encodeURIComponent(awal)}&akhir=${encodeURIComponent(akhir)}`;
    }
  }

  const { data: transaksiList, isLoading, isValidating, mutate } = useSWR<any[]>(apiUrl, fetcher, {
    refreshInterval: 10000,
    keepPreviousData: true,
    revalidateOnFocus: true,
  });

  useEffect(() => {
    if (errorPesan) setErrorPesan('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, filterTanggal, batalModal]);

  const filtered = transaksiList
    ? transaksiList.filter((t: any) => {
        const noPenjualan = (t.nomorPenjualan || t.kodePenjualan || '').toLowerCase();
        const namaKasir = (t.namaKasir || t.kasir || '').toLowerCase();
        return (
          !search ||
          noPenjualan.includes(search.toLowerCase()) ||
          namaKasir.includes(search.toLowerCase())
        );
      })
    : [];

  const handleBatalkanTransaksi = async () => {
    if (!batalModal) return;
    if (!alasanBatal.trim()) {
      alert('Alasan pembatalan wajib diisi!');
      return;
    }

    setLoadingBatal(true);
    setErrorPesan('');

    try {
      const res = await apiRequest(`/api/admin/transaksi/${batalModal.idPenjualan}/batal`, {
        method: 'POST',
        body: JSON.stringify({ alasan: alasanBatal.trim() }),
      });

      if (res.status === 'success') {
        setBatalModal(null);
        setAlasanBatal('');
        mutate();
      } else {
        setErrorPesan(res.pesan || 'Gagal membatalkan transaksi');
      }
    } catch (err: any) {
      setErrorPesan(err.message || 'Hanya Owner yang berhak membatalkan transaksi.');
    } finally {
      setLoadingBatal(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-black italic text-primary">Riwayat Transaksi Kasir</h1>
        <p className="text-xs text-neutral-muted">
          Pencatatan seluruh transaksi penjualan, cetak ulang struk, dan pembatalan transaksi oleh
          Owner.
        </p>
      </div>

      <StickyErrorBanner message={errorPesan} onClose={() => setErrorPesan('')} />

      {/* Filter Tanggal & Pencarian Sesuai PRD SCR-14 */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 p-4 rounded-3xl bg-white border border-tertiary-dark shadow-sm">
        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
          <input
            type="text"
            placeholder="Cari kode transaksi / kasir..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-full border border-tertiary-dark text-xs focus:ring-1 focus:ring-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Tombol Pilihan Cepat */}
          <div className="flex items-center gap-1 bg-tertiary/60 p-1 rounded-full border border-tertiary-dark text-xs">
            <button
              type="button"
              onClick={() => setFilterTanggal('')}
              className={`px-3 py-1.5 rounded-full font-bold transition-all ${
                !filterTanggal
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-neutral hover:text-primary'
              }`}
            >
              Semua
            </button>
            <button
              type="button"
              onClick={() => setFilterTanggal(todayStr)}
              className={`px-3 py-1.5 rounded-full font-bold transition-all ${
                filterTanggal === todayStr
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-neutral hover:text-primary'
              }`}
            >
              Hari Ini
            </button>
          </div>

          {/* Input Pemilih Tanggal */}
          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={filterTanggal}
              onChange={(e) => setFilterTanggal(e.target.value)}
              className="px-3 py-1.5 rounded-full border border-tertiary-dark text-xs bg-white focus:outline-none focus:ring-1 focus:ring-primary"
            />
            {filterTanggal && (
              <button
                type="button"
                onClick={() => setFilterTanggal('')}
                className="px-2.5 py-1 text-xs text-rose-600 hover:bg-rose-50 rounded-full font-bold transition-colors"
                title="Hapus filter tanggal"
              >
                Reset
              </button>
            )}
          </div>

          {/* Tombol Segarkan Data Manual */}
          <button
            type="button"
            onClick={() => mutate()}
            disabled={isValidating}
            className="p-2 rounded-full border border-tertiary-dark hover:bg-tertiary text-neutral hover:text-primary transition-colors flex items-center gap-1.5 text-xs font-semibold"
            title="Segarkan data transaksi langsung"
          >
            <RotateCw className={`w-3.5 h-3.5 ${isValidating ? 'animate-spin text-primary' : ''}`} />
            <span className="hidden sm:inline">Segarkan</span>
          </button>
        </div>
      </div>

      {/* Tabel Transaksi */}
      <div className="bg-white rounded-3xl border border-tertiary-dark shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-tertiary border-b border-tertiary-dark text-primary uppercase tracking-wider font-bold">
              <tr>
                <th className="py-4 px-6">Kode & Waktu</th>
                <th className="py-4 px-4">Kasir</th>
                <th className="py-4 px-4">Metode Bayar</th>
                <th className="py-4 px-4">Total Akhir</th>
                <th className="py-4 px-4">Status</th>
                <th className="py-4 px-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-tertiary-dark">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-neutral-muted">
                    Memuat riwayat transaksi...
                  </td>
                </tr>
              ) : filtered.length > 0 ? (
                filtered.map((t: any) => {
                  const isBatal = t.statusPenjualan === 'Dibatalkan';
                  const metodeLabel = t.metodePembayaran || t.metode || 'Tunai';
                  const tampilkanBukti = !isPembayaranTunai(metodeLabel) && Boolean(t.buktiPembayaran);

                  return (
                    <tr key={t.idPenjualan} className="hover:bg-tertiary/20 transition-colors">
                      <td className="py-3 px-6">
                        <span className="font-bold text-neutral text-sm block">
                          {t.nomorPenjualan}
                        </span>
                        <span className="text-[11px] text-neutral-muted">
                          {formatTanggal(t.tanggalPenjualan)}
                        </span>
                      </td>

                      <td className="py-3 px-4 font-medium text-neutral">
                        {t.namaKasir || 'Kasir'}
                      </td>

                      <td className="py-3 px-4 text-neutral font-semibold">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span>{metodeLabel}</span>
                          {tampilkanBukti && (
                            <button
                              type="button"
                              onClick={() => setDetailModal(t)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                              title="Lihat Bukti Pembayaran"
                            >
                              <ImageIcon className="w-3 h-3" />
                              <span>Bukti</span>
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 font-black text-neutral text-sm">
                        {formatRupiah(t.totalAkhir)}
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                            isBatal
                              ? 'bg-rose-50 text-rose-700 border-rose-300'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-300'
                          }`}
                        >
                          {t.statusPenjualan || 'Lunas'}
                        </span>
                      </td>

                      <td className="py-3 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Detail Transaksi */}
                          <button
                            onClick={() => setDetailModal(t)}
                            className="p-2 rounded-xl text-neutral hover:bg-tertiary hover:text-primary transition-colors"
                            title="Lihat Detail Transaksi"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Cetak Ulang Struk */}
                          <button
                            onClick={() => {
                              setDetailModal(t);
                              setTimeout(() => window.print(), 300);
                            }}
                            className="p-2 rounded-xl text-neutral hover:bg-tertiary hover:text-primary transition-colors"
                            title="Cetak Ulang Struk"
                          >
                            <Printer className="w-4 h-4" />
                          </button>

                          {/* Tombol Batalkan Khusus Owner */}
                          {user?.peran === 'Owner' && !isBatal && (
                            <button
                              onClick={() => setBatalModal(t)}
                              className="p-2 rounded-xl text-neutral hover:bg-rose-100 hover:text-rose-600 transition-colors"
                              title="Batalkan Transaksi & Pulihkan Stok (Owner)"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-neutral-muted italic">
                    Tidak ada transaksi pada filter yang dipilih.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Detail Transaksi */}
      <Modal
        isOpen={!!detailModal}
        onClose={() => setDetailModal(null)}
        title="Struk Bukti Transaksi Penjualan"
      >
        {detailModal && (
          <div className="space-y-4">
            <StrukTransaksi
              nomorTransaksi={detailModal.nomorPenjualan || detailModal.kodePenjualan}
              waktuTransaksi={detailModal.tanggalPenjualan || detailModal.tanggal}
              metodePembayaran={detailModal.metodePembayaran || detailModal.metode || 'Tunai'}
              items={detailModal.items || []}
              jumlahPembelian={detailModal.items?.reduce(
                (acc: number, i: any) => acc + Number(i.kuantitas || i.jumlah || 1),
                0
              )}
              diskon={detailModal.diskon || 0}
              bayar={detailModal.totalAkhir || detailModal.totalPenjualan}
              totalPembayaran={detailModal.totalAkhir || detailModal.totalPenjualan}
              kembalian={0}
            />

            {!isPembayaranTunai(
              detailModal.metodePembayaran || detailModal.metode || 'Tunai'
            ) &&
              detailModal.buktiPembayaran && (
                <div className="print:hidden p-3.5 rounded-2xl bg-tertiary/40 border border-tertiary-dark space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-primary">
                    <span>
                      Bukti Pembayaran (
                      {detailModal.metodePembayaran || detailModal.metode || 'Non-Tunai'})
                    </span>
                    <a
                      href={detailModal.buktiPembayaran}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Buka Gambar</span>
                    </a>
                  </div>
                  <div className="h-48 rounded-xl overflow-hidden bg-white border border-tertiary-dark flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={detailModal.buktiPembayaran}
                      alt={`Bukti pembayaran ${detailModal.nomorPenjualan || 'transaksi'}`}
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
              )}

            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                size="md"
                className="flex-1 rounded-full border-2 border-primary text-primary hover:bg-primary/5 font-bold gap-2"
                onClick={() => window.print()}
              >
                <Printer className="w-4 h-4" />
                <span>Cetak Struk</span>
              </Button>
              <Button
                variant="primary"
                size="md"
                className="flex-1 rounded-full font-bold shadow-md"
                onClick={() => setDetailModal(null)}
              >
                Tutup
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Batalkan Transaksi (Owner Only) */}
      <Modal
        isOpen={!!batalModal}
        onClose={() => setBatalModal(null)}
        title="Batalkan Transaksi Penjualan"
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-1">
            <p className="font-bold">Perhatian Pembatalan Transaksi:</p>
            <p>
              Membatalkan transaksi #{batalModal?.nomorPenjualan} akan memulihkan kembali seluruh
              stok fisik roti yang terjual secara otomatis.
            </p>
          </div>

          <div>
            <label className="text-xs font-bold text-neutral block mb-1">
              Alasan Pembatalan Transaksi *
            </label>
            <textarea
              rows={3}
              placeholder="Contoh: Pembeli salah memilih varian, nota dibatalkan..."
              value={alasanBatal}
              onChange={(e) => setAlasanBatal(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-tertiary-dark text-xs focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              variant="outline"
              size="md"
              className="flex-1"
              onClick={() => setBatalModal(null)}
            >
              Batal
            </Button>
            <Button
              variant="danger"
              size="md"
              className="flex-1"
              disabled={loadingBatal}
              onClick={handleBatalkanTransaksi}
            >
              {loadingBatal ? 'Membatalkan...' : 'Ya, Batalkan Transaksi'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}