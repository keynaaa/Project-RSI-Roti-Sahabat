'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import { ShieldCheck, Search, Filter, Clock } from 'lucide-react';
import { fetcher } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';
import { formatTanggal } from '@/lib/utils';

export default function AuditLogAdminPage() {
  const { user } = useAuthStore();
  const [filterAksi, setFilterAksi] = useState('Semua');
  const [search, setSearch] = useState('');

  const isOwnerUser = user?.peran === 'Owner' || user?.peran === 'Super Admin';

  const { data: logList, isLoading } = useSWR<any[]>(
    isOwnerUser ? '/api/admin/audit-log' : null,
    fetcher,
    { refreshInterval: 5000 }
  );

  if (user && !isOwnerUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <span className="text-5xl block">≡ƒöÆ</span>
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
    'ACCESS_DENIED',
  ];

  const filtered = logList
    ? logList.filter((l: any) => {
        const aksi = l.aksi || l.jenisAktivitas || '';
        const pengguna = l.namaPengguna || l.pengguna || '';
        const detail = l.detail || l.deskripsi || '';
        const matchAksi = filterAksi === 'Semua' || aksi === filterAksi;
        const matchSearch =
          !search ||
          aksi.toLowerCase().includes(search.toLowerCase()) ||
          pengguna.toLowerCase().includes(search.toLowerCase()) ||
          detail.toLowerCase().includes(search.toLowerCase());
        return matchAksi && matchSearch;
      })
    : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-black italic text-primary">Jejak Audit Sistem (Owner)</h1>
        <p className="text-xs text-neutral-muted">
          Pencatatan aktivitas login, perubahan harga, transaksi kasir, dan penolakan akses.
        </p>
      </div>

      {/* Filter Jenis Aksi & Search Sesuai PRD SCR-17 */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-3xl bg-white border border-tertiary-dark">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
          <input
            type="text"
            placeholder="Cari aktivitas, pengguna, atau IP..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-full border border-tertiary-dark text-xs focus:ring-1 focus:ring-primary focus:outline-hidden"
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
      <div className="bg-white rounded-3xl border border-tertiary-dark shadow-xs overflow-hidden">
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
              ) : filtered.length > 0 ? (
                filtered.map((l: any, idx: number) => {
                  const aksiStr = l.aksi || l.jenisAktivitas || 'AKTIVITAS';
                  const isDenied = aksiStr.includes('DENIED') || aksiStr.includes('FAILED');
                  return (
                    <tr key={idx} className="hover:bg-tertiary/20">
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
      </div>
    </div>
  );
}