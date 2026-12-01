'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import { Truck, MessageCircle, Printer, ArrowRight, Search, CheckCircle2, AlertCircle, Eye, Package } from 'lucide-react';
import { fetcher, apiRequest } from '@/lib/api';
import { formatTanggal } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { LabelPengiriman } from '@/components/pengiriman/LabelPengiriman';

export default function PengirimanAdminPage() {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [loadingStatusId, setLoadingStatusId] = useState<number | null>(null);
  const [errorPesan, setErrorPesan] = useState('');
  const [previewModal, setPreviewModal] = useState<any>(null);

  const { data: pengirimanList, isLoading, mutate } = useSWR<any[]>('/api/admin/pengiriman', fetcher, {
    refreshInterval: 5000,
  });

  const filtered = pengirimanList
    ? pengirimanList.filter((p: any) => {
      const noResi = (p.nomorResi || '').toLowerCase();
      const nama = (p.namaPenerima || '').toLowerCase();
      const status = p.statusPengiriman || p.status || '';
      const matchSearch =
        !search ||
        noResi.includes(search.toLowerCase()) ||
        nama.includes(search.toLowerCase());
      const matchStatus = filterStatus === 'Semua' || status === filterStatus;
      return matchSearch && matchStatus;
    })
    : [];

  const handleUpdateStatus = async (item: any) => {
    // Urutan status Diproses -> Dikirim -> Terkirim
    let targetStatus = '';
    if (item.statusPengiriman === 'Diproses') targetStatus = 'Dikirim';
    else if (item.statusPengiriman === 'Dikirim') targetStatus = 'Terkirim';
    else return;

    setLoadingStatusId(item.idPengiriman);
    setErrorPesan('');

    try {
      const res = await apiRequest(`/api/admin/pengiriman/${item.idPengiriman}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: targetStatus }),
      });

      if (res.status === 'success') {
        mutate();
      } else {
        setErrorPesan(res.pesan || 'Gagal mengubah status pengiriman');
      }
    } catch (err: any) {
      setErrorPesan(err.message || 'Lompatan status pengiriman tidak sah (ERR-SHP-03)');
    } finally {
      setLoadingStatusId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black italic text-primary">Kelola Pengiriman Produk</h1>
          <p className="text-xs text-neutral-muted">
            Pembaruan status pengiriman kurir dan draf notifikasi resi WhatsApp ke pelanggan.
          </p>
        </div>
      </div>

      {errorPesan && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorPesan}</span>
        </div>
      )}

      {/* Filter Status & Search sesuai PRD SCR-15 */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-3xl bg-white border border-tertiary-dark">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
          <input
            type="text"
            placeholder="Cari no resi / penerima..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-full border border-tertiary-dark text-xs focus:ring-1 focus:ring-primary focus:outline-hidden"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {['Semua', 'Diproses', 'Dikirim', 'Terkirim'].map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${filterStatus === s
                ? 'bg-primary text-white'
                : 'bg-tertiary text-neutral hover:bg-tertiary-dark'
                }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Tabel Pengiriman */}
      <div className="bg-white rounded-3xl border border-tertiary-dark shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-tertiary border-b border-tertiary-dark text-primary uppercase tracking-wider font-bold">
              <tr>
                <th className="py-4 px-6">No. Resi</th>
                <th className="py-4 px-4">Penerima & Alamat</th>
                <th className="py-4 px-4">Kurir</th>
                <th className="py-4 px-4">Status Pengiriman</th>
                <th className="py-4 px-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-tertiary-dark">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-neutral-muted">
                    Memuat data pengiriman...
                  </td>
                </tr>
              ) : filtered.length > 0 ? (
                filtered.map((p: any) => {
                  const status = p.statusPengiriman;
                  const isDone = status === 'Terkirim';
                  return (
                    <tr key={p.idPengiriman} className="hover:bg-tertiary/20 transition-colors">
                      <td className="py-4 px-6">
                        <span className="font-mono font-bold text-primary text-xs block">
                          {p.nomorResi}
                        </span>
                        <span className="text-[10px] text-neutral-muted">
                          {formatTanggal(p.tanggalKirim || new Date())}
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <span className="font-bold text-neutral block">{p.namaPenerima}</span>
                        <span className="text-neutral-muted text-[11px] block">
                          {p.alamatTujuan}, {p.kotaTujuan}
                        </span>
                        <span className="text-[10px] text-neutral-muted">{p.teleponPenerima}</span>
                      </td>

                      <td className="py-4 px-4">
                        <span className="font-semibold text-neutral block">{p.namaKurir}</span>
                        <span className="text-[10px] text-neutral-muted italic">(Data contoh)</span>
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold border ${status === 'Diproses'
                            ? 'bg-neutral-100 text-neutral-700 border-neutral-300'
                            : status === 'Dikirim'
                              ? 'bg-purple-100 text-purple-700 border-purple-300'
                              : 'bg-emerald-100 text-emerald-700 border-emerald-300'
                            }`}
                        >
                          {status}
                        </span>
                      </td>

                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Tombol Kirim Info WhatsApp */}
                          {p.teleponPenerima && (
                            <a
                              href={`https://wa.me/${p.teleponPenerima.replace(/^0/, '62')}?text=Halo%20${encodeURIComponent(
                                p.namaPenerima
                              )},%20pesanan%20Roti%20Sahabat%20Anda%20sedang%20dalam%20pengiriman%20dengan%20nomor%20resi%20${p.nomorResi
                                }.%20Lacak%20di%20situs%20kami.`}
                              target="_blank"
                              rel="noreferrer"
                              className="p-2 rounded-xl text-emerald-600 hover:bg-emerald-50 transition-colors"
                              title="Kirim Info Resi ke WhatsApp Pelanggan"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </a>
                          )}

                          {/* Tombol Preview & Cetak Label Pengiriman */}
                          <button
                            onClick={() => setPreviewModal(p)}
                            className="p-2 rounded-xl text-primary hover:bg-tertiary transition-colors flex items-center gap-1.5"
                            title="Preview & Cetak Label Pengiriman"
                          >
                            <Eye className="w-4 h-4" />
                            <span className="text-[11px] font-semibold hidden md:inline">Preview Label</span>
                          </button>

                          {/* Tombol Ubah Status Berikutnya */}
                          {!isDone && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-xs py-1 px-3 gap-1"
                              disabled={loadingStatusId === p.idPengiriman}
                              onClick={() => handleUpdateStatus(p)}
                            >
                              <span>
                                {status === 'Diproses' ? 'Set Dikirim' : 'Set Terkirim'}
                              </span>
                              <ArrowRight className="w-3 h-3" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-neutral-muted italic">
                    Tidak ada pengiriman dalam filter saat ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Preview & Cetak Label Pengiriman */}
      <Modal
        isOpen={!!previewModal}
        onClose={() => setPreviewModal(null)}
        title="Preview Label Pengiriman"
      >
        {previewModal && (
          <div className="space-y-4">
            {/* Header info modal */}
            <div className="flex items-center gap-2 p-3 rounded-2xl bg-primary/5 text-primary text-xs">
              <Package className="w-4 h-4 shrink-0" />
              <span>
                Label siap dicetak dan ditempelkan pada paket box / plastik pesanan pelanggan.
              </span>
            </div>

            {/* Area Label Pengiriman */}
            <LabelPengiriman
              nomorResi={previewModal.nomorResi}
              kodePesanan={previewModal.kodePesanan}
              namaKurir={previewModal.namaKurir || previewModal.kurir}
              namaPenerima={previewModal.namaPenerima}
              teleponPenerima={previewModal.teleponPenerima}
              alamatTujuan={previewModal.alamatTujuan}
              kotaTujuan={previewModal.kotaTujuan}
              tanggalKirim={previewModal.tanggalKirim}
              items={previewModal.items}
            />

            {/* Tombol Aksi Modal */}
            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                size="md"
                className="flex-1 rounded-full border-2 border-primary text-primary hover:bg-primary/5 font-bold gap-2"
                onClick={() => window.print()}
              >
                <Printer className="w-4 h-4" />
                <span>Cetak Label Pengiriman</span>
              </Button>
              <Button
                variant="ghost"
                size="md"
                className="rounded-full px-5 text-neutral-muted hover:text-neutral"
                onClick={() => setPreviewModal(null)}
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
