'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import {
  ShoppingBag,
  ArrowRight,
  MessageCircle,
  Clock,
  Search,
  Store,
  Truck,
  Trash2,
  Eye,
  ExternalLink,
  Upload,
} from 'lucide-react';
import { fetcher, apiRequest, uploadGambar } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';
import { formatRupiah, formatTanggal, isPembayaranTunai } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { StickyErrorBanner } from '@/components/ui/StickyErrorBanner';

export default function PesananMasukAdminPage() {
  const { user } = useAuthStore();
  const isOwner = user?.peran === 'Owner' || user?.peran === 'Super Admin';

  const [search, setSearch] = useState('');
  const [filterMetode, setFilterMetode] = useState('Semua');
  const [statusTab, setStatusTab] = useState<'Baru' | 'Semua'>('Baru');
  const [pesananHapus, setPesananHapus] = useState<any>(null);
  const [loadingHapus, setLoadingHapus] = useState(false);
  const [buktiModal, setBuktiModal] = useState<any>(null);
  const [uploadingBukti, setUploadingBukti] = useState(false);
  const [uploadBuktiError, setUploadBuktiError] = useState('');
  const [pesanGalat, setPesanGalat] = useState('');

  const apiUrl = statusTab === 'Baru' ? '/api/admin/pesanan?status=Baru' : '/api/admin/pesanan?status=all';
  const { data: pesananList, isLoading, mutate } = useSWR<any[]>(apiUrl, fetcher, {
    refreshInterval: 5000,
    keepPreviousData: true,
  });

  useEffect(() => {
    if (pesanGalat) setPesanGalat('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, filterMetode, statusTab]);

  const handleKonfirmasiHapus = async () => {
    if (!pesananHapus || !isOwner) return;
    setLoadingHapus(true);
    setPesanGalat('');

    try {
      const res = await apiRequest(`/api/admin/pesanan/${pesananHapus.idPesanan}`, {
        method: 'DELETE',
      });
      if (res.status === 'success') {
        setPesananHapus(null);
        await mutate();
      } else {
        setPesanGalat(res.pesan || 'Gagal menghapus pesanan masuk');
      }
    } catch (err: any) {
      setPesanGalat(err.message || 'Gagal menghapus pesanan masuk. Khusus Owner.');
    } finally {
      setLoadingHapus(false);
    }
  };

  const handleUploadBuktiAdmin = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !buktiModal) return;

    setUploadBuktiError('');
    if (!file.type.startsWith('image/')) {
      setUploadBuktiError('Harap pilih file gambar (JPG, PNG, WEBP, atau GIF).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadBuktiError('Ukuran file maksimal 5 MB.');
      return;
    }

    setUploadingBukti(true);
    try {
      const uploaded = await uploadGambar(
        `/api/pesanan/${buktiModal.idPesanan}/bukti-pembayaran`,
        file
      );
      setBuktiModal({ ...buktiModal, buktiPembayaran: uploaded.url });
      await mutate();
    } catch (err: any) {
      setUploadBuktiError(err.message || 'Gagal mengunggah bukti pembayaran.');
    } finally {
      setUploadingBukti(false);
    }
  };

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

      <StickyErrorBanner message={pesanGalat} onClose={() => setPesanGalat('')} />

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-3xl bg-white border border-tertiary-dark">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
          <input
            type="text"
            placeholder="Cari no pesanan / pelanggan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-full border border-tertiary-dark text-xs focus:ring-1 focus:ring-primary focus:outline-none"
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
                  ? 'bg-primary text-white shadow-sm'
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
                  ? 'bg-primary text-white shadow-sm'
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
      <div className="bg-white rounded-3xl border border-tertiary-dark shadow-sm overflow-hidden">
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
                            {item.namaProduk} <span className="font-bold">× {item.kuantitas}</span>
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
                                : p.status === 'Kedaluwarsa' || p.status === 'Dibatalkan'
                                ? 'bg-rose-50 text-rose-700 border-rose-300'
                                : 'bg-blue-50 text-blue-700 border-blue-300'
                            }`}
                          >
                            {p.status}
                          </span>
                        )}
                        {isPembayaranTunai(p.metodePembayaran) ? (
                          <span className="inline-block w-fit px-2 py-0.5 rounded-full text-[10px] font-bold border bg-neutral/5 text-neutral-muted border-tertiary-dark">
                            Tunai (Tanpa Bukti)
                          </span>
                        ) : (
                          <span
                            className={`inline-block w-fit px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              p.buktiPembayaran
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {p.buktiPembayaran ? 'Bukti Bayar Ada' : 'Belum Upload Bukti'}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {!isPembayaranTunai(p.metodePembayaran) &&
                          (p.buktiPembayaran ||
                            (p.status !== 'Kedaluwarsa' && p.status !== 'Dibatalkan')) && (
                            <button
                              type="button"
                              onClick={() => {
                                setUploadBuktiError('');
                                setBuktiModal(p);
                              }}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                                p.buktiPembayaran
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-tertiary text-primary border-tertiary-dark hover:bg-tertiary-dark'
                              }`}
                              title={
                                p.buktiPembayaran
                                  ? 'Lihat / Ganti Bukti Pembayaran'
                                  : 'Upload Bukti Pembayaran'
                              }
                            >
                              {p.buktiPembayaran ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <Upload className="w-3.5 h-3.5" />
                              )}
                              <span>{p.buktiPembayaran ? 'Bukti' : 'Upload Bukti'}</span>
                            </button>
                          )}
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

                        {/* Tombol Proses ke Kasir & Hapus (Khusus Owner) */}
                        {p.status === 'Baru' ? (
                          <>
                            <Link href={`/admin/kasir?idPesanan=${p.idPesanan}`}>
                              <Button variant="primary" size="sm" className="text-xs gap-1.5">
                                <span>Proses di Kasir</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </Button>
                            </Link>
                            {isOwner && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPesanGalat('');
                                  setPesananHapus(p);
                                }}
                                className="p-2 rounded-xl text-neutral hover:bg-rose-100 hover:text-rose-600 transition-colors"
                                title="Hapus Pesanan Masuk (Owner)"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </>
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

      {/* Modal Konfirmasi Hapus Pesanan Masuk (Khusus Owner) */}
      <Modal
        isOpen={!!pesananHapus}
        onClose={() => setPesananHapus(null)}
        title="Konfirmasi Hapus Pesanan"
      >
        <div className="space-y-4">
          <p className="text-sm text-neutral/80">
            Apakah Anda yakin ingin menghapus pesanan masuk{' '}
            <strong className="text-primary">{pesananHapus?.nomorPesanan}</strong>
            {pesananHapus?.namaPelanggan ? ` atas nama ${pesananHapus.namaPelanggan}` : ''}?
          </p>
          <p className="text-xs text-neutral-muted">
            Pesanan yang dihapus tidak dapat dikembalikan dan tidak akan muncul di daftar kasir.
          </p>

          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              size="md"
              className="flex-1"
              onClick={() => setPesananHapus(null)}
            >
              Batal
            </Button>
            <Button
              variant="danger"
              size="md"
              className="flex-1"
              disabled={loadingHapus}
              onClick={handleKonfirmasiHapus}
            >
              {loadingHapus ? 'Menghapus...' : 'Ya, Hapus'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Lihat / Upload Bukti Pembayaran Non-Tunai */}
      <Modal
        isOpen={!!buktiModal}
        onClose={() => {
          setBuktiModal(null);
          setUploadBuktiError('');
        }}
        title={`Bukti Pembayaran ${buktiModal?.nomorPesanan || ''}`}
      >
        {buktiModal && (
          <div className="space-y-4">
            <div className="text-xs text-neutral-muted flex flex-wrap justify-between gap-2">
              <span>
                Pelanggan: <strong className="text-neutral">{buktiModal.namaPelanggan}</strong>
              </span>
              <span>
                Estimasi Total:{' '}
                <strong className="text-primary">{formatRupiah(buktiModal.totalEstimasi)}</strong>
              </span>
            </div>

            {uploadBuktiError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {uploadBuktiError}
              </div>
            )}

            {buktiModal.buktiPembayaran ? (
              <div className="rounded-2xl border border-tertiary-dark bg-tertiary/30 p-3 flex items-center justify-center max-h-[65vh] overflow-auto">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={buktiModal.buktiPembayaran}
                  alt={`Bukti pembayaran ${buktiModal.nomorPesanan}`}
                  className="max-h-[60vh] w-auto rounded-xl object-contain"
                />
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-tertiary-dark bg-tertiary/20 p-8 text-center text-xs text-neutral-muted">
                Pelanggan belum mengunggah bukti pembayaran. Anda dapat mengunggahkannya di bawah
                jika pelanggan mengirim bukti lewat WhatsApp.
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {buktiModal.status !== 'Kedaluwarsa' && buktiModal.status !== 'Dibatalkan' && (
                <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-primary text-white text-xs font-bold cursor-pointer hover:bg-primary/90 transition-colors">
                  <Upload className="w-4 h-4" />
                  <span>
                    {uploadingBukti
                      ? 'Mengunggah...'
                      : buktiModal.buktiPembayaran
                      ? 'Ganti Bukti'
                      : 'Unggah Bukti'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    disabled={uploadingBukti}
                    onChange={handleUploadBuktiAdmin}
                  />
                </label>
              )}
              {buktiModal.buktiPembayaran && (
                <a
                  href={buktiModal.buktiPembayaran}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1"
                >
                  <Button variant="outline" size="md" className="w-full gap-1.5">
                    <ExternalLink className="w-4 h-4" />
                    <span>Buka Penuh</span>
                  </Button>
                </a>
              )}
              <Button
                variant="outline"
                size="md"
                className="flex-1"
                onClick={() => {
                  setBuktiModal(null);
                  setUploadBuktiError('');
                }}
              >
                Tutup
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}