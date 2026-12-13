'use client';

import React, { useState, useEffect, useMemo } from 'react';
import useSWR from 'swr';
import { Search, Clock, ChevronLeft, ChevronRight } from 'lucide-react';
import { fetcher } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';
import { formatTanggal } from '@/lib/utils';
import { StickyErrorBanner } from '@/components/ui/StickyErrorBanner';

const PAGE_SIZE = 50;

export default function AuditLogAdminPage() {
  const { user } = useAuthStore();
  const [filterAksi, setFilterAksi] = useState('Semua');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const isOwnerUser = user?.peran === 'Owner' || user?.peran === 'Super Admin';

  useEffect(() => {
    setPage(1);
  }, [filterAksi, search]);

  const apiUrl = useMemo(() => {
    if (!isOwnerUser) return null;
    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
    });
    if (filterAksi !== 'Semua') params.set('aksi', filterAksi);
    if (search.trim()) params.set('q', search.trim());
    return `/api/admin/audit-log?${params.toString()}`;
  }, [isOwnerUser, page, filterAksi, search]);

  const { data, isLoading, error } = useSWR<any>(apiUrl, fetcher, {
    refreshInterval: 5000,
    keepPreviousData: true,
  });

  if (user && !isOwnerUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <span className="text-5xl block">🔒</span>
        <h2 className="text-2xl font-bold text-primary">Akses Ditolak (Owner Saja)</h2>
        <p className="text-xs text-neutral-muted">
          Jejak audit keamanan sistem hanya dapat ditinjau oleh Owner.
        </p>
      </div>
    );
  }

  const aksiList = [
    'Semua',
    'LOGIN_SUCCESS',
    'LOGIN_FAILED',
    'PRICE_CHANGED',
    'TRANSACTION_RECORDED',
    'TRANSACTION_CANCELLED',
    'ORDER_DELETED',
    'ACCESS_DENIED',
  ];

  const logs: any[] = Array.isArray(data) ? data : data?.items || [];
  const total: number = data?.total ?? logs.length;
  const totalPages: number = data?.totalPages ?? Math.max(1, Math.ceil(total / PAGE_SIZE));

  const startRow = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endRow = Math.min(page * PAGE_SIZE, total);

  const pageNumbers = useMemo(() => {
    const pages: (number | 'ellipsis')[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }
    pages.push(1);
    if (page > 3) pages.push('ellipsis');
    const start = Math.max(2, page - 1);
    const end = Math.min(totalPages - 1, page + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (page < totalPages - 2) pages.push('ellipsis');
    pages.push(totalPages);
    return pages;
  }, [page, totalPages]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-black italic text-primary">Jejak Audit Sistem (Owner)</h1>
        <p className="text-xs text-neutral-muted">
          Pencatatan aktivitas login, perubahan harga, transaksi kasir, dan penolakan akses.
        </p>
      </div>

      <StickyErrorBanner
        message={error ? error.message || 'Gagal memuat catatan audit log' : ''}
      />

      {/* Filter Jenis Aksi & Search Sesuai PRD SCR-17 */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-3xl bg-white border border-tertiary-dark">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
          <input
            type="text"
            placeholder="Cari aktivitas, pengguna, atau IP..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-full border border-tertiary-dark text-xs focus:ring-1 focus:ring-primary focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto scrollbar-none">
          {aksiList.map((a) => (
            <button
              key={a}
              onClick={() => setFilterAksi(a)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all shrink-0 ${
                filterAksi === a
                  ? 'bg-primary text-white'
                  : 'bg-tertiary text-neutral hover:bg-tertiary-dark'
              }`}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      {/* Tabel Audit Log */}
      <div className="bg-white rounded-3xl border border-tertiary-dark shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-tertiary border-b border-tertiary-dark text-primary uppercase tracking-wider font-bold">
              <tr>
                <th className="py-4 px-6">Waktu Kejadian</th>
                <th className="py-4 px-4">Pengguna</th>
                <th className="py-4 px-4">Jenis Aksi</th>
                <th className="py-4 px-4">IP Address</th>
                <th className="py-4 px-6">Keterangan Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-tertiary-dark">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-neutral-muted">
                    Memuat catatan audit...
                  </td>
                </tr>
              ) : logs.length > 0 ? (
                logs.map((l: any, idx: number) => {
                  const aksiStr = l.aksi || l.jenisAktivitas || 'AKTIVITAS';
                  const isDenied = aksiStr.includes('DENIED') || aksiStr.includes('FAILED');
                  return (
                    <tr key={l.idAudit ?? idx} className="hover:bg-tertiary/20">
                      <td className="py-3 px-6 text-neutral-muted whitespace-nowrap">
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          {formatTanggal(l.waktu)}
                        </span>
                      </td>

                      <td className="py-3 px-4 font-bold text-neutral">
                        {l.namaPengguna || 'Sistem'}
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                            isDenied
                              ? 'bg-rose-100 text-rose-700 border-rose-300'
                              : 'bg-emerald-100 text-emerald-700 border-emerald-300'
                          }`}
                        >
                          {l.aksi}
                        </span>
                      </td>

                      <td className="py-3 px-4 font-mono text-[11px] text-neutral-muted">
                        {l.alamatIp || '127.0.0.1'}
                      </td>

                      <td className="py-3 px-6 text-neutral/80 max-w-xs truncate">
                        {l.detail || '-'}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-neutral-muted italic">
                    Belum ada rekaman audit log pada kriteria ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination 50 Baris per Halaman */}
        <div className="px-6 py-4 border-t border-tertiary-dark bg-tertiary/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <span className="text-neutral-muted font-medium">
            {total > 0
              ? `Menampilkan ${startRow}–${endRow} dari ${total} catatan (Halaman ${page} dari ${totalPages})`
              : 'Menampilkan 0 catatan'}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="px-3 py-1.5 rounded-full border border-tertiary-dark bg-white text-neutral font-bold flex items-center gap-1 hover:bg-tertiary disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Sebelumnya</span>
            </button>

            <div className="flex items-center gap-1">
              {pageNumbers.map((num, i) =>
                num === 'ellipsis' ? (
                  <span key={`e-${i}`} className="px-2 text-neutral-muted">
                    ...
                  </span>
                ) : (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setPage(num)}
                    className={`w-8 h-8 rounded-full font-bold transition-all ${
                      page === num
                        ? 'bg-primary text-white shadow-sm'
                        : 'bg-white border border-tertiary-dark text-neutral hover:bg-tertiary'
                    }`}
                  >
                    {num}
                  </button>
                )
              )}
            </div>

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="px-3 py-1.5 rounded-full border border-tertiary-dark bg-white text-neutral font-bold flex items-center gap-1 hover:bg-tertiary disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <span>Berikutnya</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}