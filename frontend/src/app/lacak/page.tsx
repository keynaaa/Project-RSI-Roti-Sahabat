'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Truck, Clock, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';
import { Button } from '@/components/ui/Button';
import { StickyErrorBanner } from '@/components/ui/StickyErrorBanner';

export default function LacakPage() {
  const router = useRouter();
  const { user, hasHydrated } = useAuthStore();

  const [resi, setResi] = useState('');
  const [hasil, setHasil] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [errorPesan, setErrorPesan] = useState('');
  const errorResiRef = useRef<string | null>(null);

  useEffect(() => {
    if (!errorPesan) {
      errorResiRef.current = null;
      return;
    }
    if (hasil) {
      setErrorPesan('');
      return;
    }
    if (errorResiRef.current === null) {
      errorResiRef.current = resi;
      return;
    }
    if (errorResiRef.current !== resi) {
      setErrorPesan('');
    }
  }, [errorPesan, resi, hasil]);

  useEffect(() => {
    if (hasHydrated && !user) {
      const target =
        typeof window !== 'undefined'
          ? window.location.pathname + window.location.search
          : '/lacak';
      router.replace(`/login?redirect=${encodeURIComponent(target)}`);
    }
  }, [hasHydrated, user, router]);

  useEffect(() => {
    if (!hasHydrated || !user) return;
    const params = new URLSearchParams(window.location.search);
    const resiParam = params.get('resi');
    if (resiParam && resiParam.trim()) {
      const clean = resiParam.trim();
      setResi(clean);
      setLoading(true);
      apiRequest(`/api/lacak?resi=${encodeURIComponent(clean)}`)
        .then((res) => {
          if (res.status === 'success' && res.data) setHasil(res.data);
          else setErrorPesan(res.pesan || 'Nomor resi tidak ditemukan');
        })
        .catch((err: any) => {
          setErrorPesan(err.message || 'Nomor resi tidak ditemukan atau belum terdaftar.');
        })
        .finally(() => setLoading(false));
    }
  }, [hasHydrated, user]);

  if (!hasHydrated || !user) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-bold text-neutral-muted">
          Memeriksa sesi login...
        </span>
      </div>
    );
  }

  const handleLacak = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resi.trim()) return;

    setLoading(true);
    setErrorPesan('');
    setHasil(null);

    try {
      const res = await apiRequest(`/api/lacak?resi=${encodeURIComponent(resi.trim())}`);
      if (res.status === 'success' && res.data) {
        setHasil(res.data);
      } else {
        setErrorPesan(res.pesan || 'Nomor resi tidak ditemukan');
      }
    } catch (err: any) {
      setErrorPesan(err.message || 'Nomor resi tidak ditemukan atau belum terdaftar.');
    } finally {
      setLoading(false);
    }
  };

  const statusUrutan = ['Diproses', 'Dikirim', 'Terkirim'];
  const getStatusIndex = (status: string) => statusUrutan.indexOf(status);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Kartu Lavender di Tengah sesuai PRD SCR-16 */}
      <div className="p-8 sm:p-10 rounded-3xl bg-tertiary border border-tertiary-dark text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-white text-primary mx-auto flex items-center justify-center shadow-sm">
          <Truck className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-black italic text-primary">Lacak Pengiriman Pesanan</h1>
        <p className="text-sm text-neutral-muted max-w-md mx-auto">
          Masukkan nomor resi yang Anda dapatkan saat pesanan dikirimkan oleh kurir toko.
        </p>

        {/* Input Nomor Resi & Tombol Pil */}
        <form onSubmit={handleLacak} className="max-w-md mx-auto flex gap-2 pt-2">
          <input
            type="text"
            placeholder="Contoh: RESI-202611-001"
            value={resi}
            onChange={(e) => setResi(e.target.value)}
            className="flex-1 px-4 py-3 rounded-full bg-white border border-tertiary-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary shadow-sm uppercase tracking-wider font-semibold"
          />
          <Button variant="primary" size="md" disabled={loading} className="px-6 shrink-0">
            {loading ? 'Mencari...' : 'Lacak Resi'}
          </Button>
        </form>
      </div>

      {/* Pesan Galat */}
      <StickyErrorBanner message={errorPesan} onClose={() => setErrorPesan('')} />

      {/* Hasil Pelacakan Garis Waktu */}
      {hasil && (
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-tertiary-dark shadow-sm space-y-6 animate-in fade-in">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-4 border-b border-tertiary-dark">
            <div>
              <span className="text-xs text-neutral-muted font-bold uppercase tracking-wider block">
                Nomor Resi:
              </span>
              <span className="text-xl font-black italic text-primary">{hasil.nomorResi}</span>
            </div>
            <div className="text-right">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-tertiary text-primary">
                Kurir: {hasil.namaKurir}
              </span>
            </div>
          </div>

          {/* Info Tujuan Disamarkan */}
          <div className="grid grid-cols-2 gap-4 text-xs bg-tertiary/40 p-4 rounded-2xl">
            <div>
              <span className="text-neutral-muted block">Penerima (Disamarkan):</span>
              <strong className="text-neutral text-sm">{hasil.namaPenerima}</strong>
            </div>
            <div>
              <span className="text-neutral-muted block">Kota Tujuan:</span>
              <strong className="text-neutral text-sm">{hasil.kotaTujuan || 'Kebumen'}</strong>
            </div>
          </div>

          {/* Garis Waktu Vertikal 3 Langkah: Diproses -> Dikirim -> Terkirim */}
          <div className="py-4 space-y-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-muted">
              Garis Waktu Pengiriman
            </h3>

            <div className="relative pl-8 space-y-8 before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-tertiary-dark">
              {statusUrutan.map((status, index) => {
                const currentIndex = getStatusIndex(hasil.statusPengiriman);
                const isPassed = index <= currentIndex;
                const isCurrent = index === currentIndex;

                return (
                  <div key={status} className="relative">
                    {/* Bullet */}
                    <div
                      className={`absolute -left-8 top-0.5 w-7 h-7 rounded-full flex items-center justify-center border-2 ${
                        isCurrent
                          ? 'bg-primary border-primary text-white shadow-md'
                          : isPassed
                          ? 'bg-emerald-500 border-emerald-500 text-white'
                          : 'bg-white border-tertiary-dark text-neutral-muted'
                      }`}
                    >
                      {isPassed ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <span className="text-[10px] font-bold">{index + 1}</span>
                      )}
                    </div>

                    <div>
                      <h4
                        className={`text-sm font-bold ${
                          isCurrent
                            ? 'text-primary text-base font-black italic'
                            : isPassed
                            ? 'text-neutral'
                            : 'text-neutral-muted'
                        }`}
                      >
                        Status: {status}
                      </h4>
                      <p className="text-xs text-neutral-muted mt-0.5">
                        {status === 'Diproses' && 'Pesanan sedang dikemas rapi di toko.'}
                        {status === 'Dikirim' && 'Pesanan telah dibawa oleh kurir pengantar.'}
                        {status === 'Terkirim' && 'Pesanan telah sampai di alamat tujuan.'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      )}
    </div>
  );
}