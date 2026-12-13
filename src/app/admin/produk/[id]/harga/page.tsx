'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import useSWR from 'swr';
import { ArrowLeft, DollarSign, CheckCircle2 } from 'lucide-react';
import { fetcher, apiRequest } from '@/lib/api';
import { formatRupiah, formatTanggal } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { StickyErrorBanner } from '@/components/ui/StickyErrorBanner';

export default function UbahHargaPage() {
  const router = useRouter();
  const params = useParams();
  const idProduk = params?.id;

  const [hargaBaru, setHargaBaru] = useState<number | string>('');
  const [loading, setLoading] = useState(false);
  const [suksesPesan, setSuksesPesan] = useState('');
  const [errorPesan, setErrorPesan] = useState('');

  // Ambil detail produk
  const { data: produk, mutate: mutateProduk } = useSWR<any>(
    idProduk ? `/api/admin/produk/${idProduk}` : null,
    fetcher
  );

  // Ambil riwayat perubahan harga
  const { data: riwayat, mutate: mutateRiwayat } = useSWR<any[]>(
    idProduk ? `/api/admin/produk/${idProduk}/riwayat-harga` : null,
    fetcher
  );

  const hargaLama = produk?.harga || 0;
  const selisih = Number(hargaBaru) ? Number(hargaBaru) - hargaLama : 0;
  const errorSnapshotRef = useRef<string | null>(null);

  useEffect(() => {
    if (!errorPesan) {
      errorSnapshotRef.current = null;
      return;
    }

    const angka = Number(hargaBaru);
    if (errorPesan.includes('nominal harga baru')) {
      if (angka > 0) setErrorPesan('');
      return;
    }
    if (errorPesan.includes('berbeda dari harga saat ini') || errorPesan.includes('ERR-PRC-02')) {
      if (angka > 0 && angka !== hargaLama) setErrorPesan('');
      return;
    }

    const cur = String(hargaBaru);
    if (errorSnapshotRef.current === null) {
      errorSnapshotRef.current = cur;
      return;
    }
    if (errorSnapshotRef.current !== cur) {
      setErrorPesan('');
    }
  }, [errorPesan, hargaBaru, hargaLama]);

  const handleSimpanHarga = async (e: React.FormEvent) => {
    e.preventDefault();
    const angkaHarga = Number(hargaBaru);
    if (!angkaHarga || angkaHarga <= 0) {
      setErrorPesan('Masukkan nominal harga baru yang valid!');
      return;
    }
    if (angkaHarga === hargaLama) {
      setErrorPesan('Harga baru harus berbeda dari harga saat ini (ERR-PRC-02)!');
      return;
    }

    setLoading(true);
    setErrorPesan('');
    setSuksesPesan('');

    try {
      const res = await apiRequest(`/api/admin/produk/${idProduk}/harga`, {
        method: 'PATCH',
        body: JSON.stringify({ hargaBaru: angkaHarga }),
      });

      if (res.status === 'success') {
        setSuksesPesan('Harga produk berhasil diperbarui dan dicatat dalam riwayat!');
        setHargaBaru('');
        mutateProduk();
        mutateRiwayat();
      } else {
        setErrorPesan(res.pesan || 'Gagal mengubah harga produk');
      }
    } catch (err: any) {
      setErrorPesan(err.message || 'Gagal memperbarui harga.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex items-center gap-3">
        <Link href="/admin/produk">
          <Button variant="ghost" size="icon" aria-label="Kembali">
            <ArrowLeft className="w-5 h-5 text-neutral" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-black italic text-primary">Ubah Harga & Riwayat</h1>
          <p className="text-xs text-neutral-muted">
            Perbarui harga produk dan pantau jejak audit perubahan harga.
          </p>
        </div>
      </div>

      <StickyErrorBanner message={errorPesan} onClose={() => setErrorPesan('')} />

      {suksesPesan && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{suksesPesan}</span>
        </div>
      )}

      {/* Kartu Atas: Ubah Harga sesuai PRD SCR-06 */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-tertiary-dark shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-4 border-b border-tertiary-dark">
          <div>
            <span className="text-xs font-bold text-neutral-muted uppercase tracking-wider block">
              Nama Produk:
            </span>
            <span className="text-2xl font-black italic text-primary">
              {produk?.namaProduk}
            </span>
          </div>
          <div>
            <span className="text-xs font-bold text-neutral-muted uppercase tracking-wider block">
              Harga Saat Ini:
            </span>
            <span className="text-2xl font-black text-neutral">
              {formatRupiah(hargaLama)}
            </span>
          </div>
        </div>

        <form onSubmit={handleSimpanHarga} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <label className="text-xs font-bold text-neutral block mb-1">
                Masukkan Harga Baru (Rp) *
              </label>
              <input
                type="number"
                placeholder="Contoh: 22000"
                value={hargaBaru}
                onChange={(e) => setHargaBaru(e.target.value)}
                className="w-full px-4 py-2.5 rounded-full border border-tertiary-dark text-sm focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </div>

            <div>
              {/* Lencana Selisih sesuai PRD (+Rp hijau, -Rp merah) */}
              {Number(hargaBaru) > 0 && selisih !== 0 && (
                <div className="mb-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-black border ${
                      selisih > 0
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : 'bg-rose-100 text-rose-800 border-rose-300'
                    }`}
                  >
                    Selisih: {selisih > 0 ? `+${formatRupiah(selisih)}` : formatRupiah(selisih)}
                  </span>
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                size="md"
                className="w-full gap-2"
                disabled={loading}
              >
                <DollarSign className="w-4 h-4" />
                <span>{loading ? 'Menyimpan...' : 'Perbarui Harga'}</span>
              </Button>
            </div>
          </div>
        </form>
      </div>

      {/* Tabel Riwayat Perubahan Harga sesuai PRD SCR-06 */}
      <div className="space-y-4">
        <h3 className="text-lg font-black italic text-primary">
          Tabel Riwayat Perubahan Harga
        </h3>

        <div className="bg-white rounded-3xl border border-tertiary-dark shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-tertiary border-b border-tertiary-dark text-primary uppercase tracking-wider font-bold">
                <tr>
                  <th className="py-3.5 px-6">Waktu Perubahan</th>
                  <th className="py-3.5 px-4">Harga Lama</th>
                  <th className="py-3.5 px-4">Harga Baru</th>
                  <th className="py-3.5 px-4">Selisih</th>
                  <th className="py-3.5 px-6">Pengubah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tertiary-dark">
                {riwayat && riwayat.length > 0 ? (
                  riwayat.map((r: any) => {
                    const selisihItem = r.hargaBaru - r.hargaLama;
                    return (
                      <tr key={r.idRiwayat} className="hover:bg-tertiary/20">
                        <td className="py-3 px-6 text-neutral-muted">
                          {formatTanggal(r.tanggalUbah || r.waktu)}
                        </td>
                        <td className="py-3 px-4 text-neutral font-medium">
                          {formatRupiah(r.hargaLama)}
                        </td>
                        <td className="py-3 px-4 font-bold text-neutral">
                          {formatRupiah(r.hargaBaru)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              selisihItem > 0
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {selisihItem > 0
                              ? `+${formatRupiah(selisihItem)}`
                              : formatRupiah(selisihItem)}
                          </span>
                        </td>
                        <td className="py-3 px-6 font-semibold text-primary">
                          {r.namaPengubah || r.pengguna || 'Staf Toko'}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-neutral-muted italic">
                      Belum ada catatan riwayat perubahan harga untuk produk ini.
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