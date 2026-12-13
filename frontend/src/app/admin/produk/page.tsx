'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import Image from 'next/image';
import { Plus, Search, Edit3, DollarSign, Trash2, PackagePlus } from 'lucide-react';
import { fetcher, apiRequest } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';
import { formatRupiah } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { StickyErrorBanner } from '@/components/ui/StickyErrorBanner';

export default function DaftarProdukAdminPage() {
  const { user } = useAuthStore();
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('Semua');

  const [produkHapus, setProdukHapus] = useState<any>(null);
  const [loadingHapus, setLoadingHapus] = useState(false);
  const [pesanGalat, setPesanGalat] = useState('');

  // State untuk kelola / tambah stok
  const [produkStok, setProdukStok] = useState<any>(null);
  const [modeStok, setModeStok] = useState<'tambah' | 'atur'>('tambah');
  const [inputJumlahStok, setInputJumlahStok] = useState<number | string>('');
  const [keteranganStok, setKeteranganStok] = useState('');
  const [loadingStok, setLoadingStok] = useState(false);
  const [pesanStokError, setPesanStokError] = useState('');
  const [pesanStokSukses, setPesanStokSukses] = useState('');

  useEffect(() => {
    if (!pesanStokError) return;
    const jumlah = Number(inputJumlahStok);
    if (
      inputJumlahStok !== '' &&
      !isNaN(jumlah) &&
      ((modeStok === 'tambah' && jumlah > 0) || (modeStok === 'atur' && jumlah >= 0))
    ) {
      setPesanStokError('');
    }
  }, [pesanStokError, inputJumlahStok, modeStok]);

  useEffect(() => {
    if (pesanGalat) {
      setPesanGalat('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, selectedCat]);

  // Fetch daftar produk admin
  const { data: produkData, isLoading, mutate } = useSWR<any>('/api/admin/produk', fetcher, {
    refreshInterval: 5000,
  });

  const produkList: any[] = Array.isArray(produkData) ? produkData : (produkData?.items || []);

  const categories = ['Semua', 'Roti', 'Bolu', 'Kue Kering', 'Bolen', 'Lainnya'];

  const filteredProduk = produkList.filter((p: any) => {
    const matchCat = selectedCat === 'Semua' || p.kategori === selectedCat;
    const matchSearch =
      !search || p.namaProduk.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const handleKonfirmasiHapus = async () => {
    if (!produkHapus) return;
    setLoadingHapus(true);
    setPesanGalat('');

    try {
      const res = await apiRequest(`/api/admin/produk/${produkHapus.idProduk}`, {
        method: 'DELETE',
      });
      if (res.status === 'success') {
        setProdukHapus(null);
        mutate();
      } else {
        setPesanGalat(res.pesan || 'Gagal menghapus produk');
      }
    } catch (err: any) {
      setPesanGalat(err.message || 'Gagal menghapus produk. Khusus Owner.');
    } finally {
      setLoadingHapus(false);
    }
  };

  const handleSimpanStok = async () => {
    if (!produkStok) return;
    const jumlah = Number(inputJumlahStok);
    if (isNaN(jumlah) || (modeStok === 'tambah' && jumlah <= 0) || (modeStok === 'atur' && jumlah < 0)) {
      setPesanStokError('Harap masukkan angka jumlah stok yang valid.');
      return;
    }

    const stokBaru = modeStok === 'tambah' ? (Number(produkStok.stok) || 0) + jumlah : jumlah;
    const targetVarianId = produkStok.idVarian || produkStok.idProduk;

    setLoadingStok(true);
    setPesanStokError('');
    setPesanStokSukses('');

    try {
      const res = await apiRequest(`/api/admin/stok/${targetVarianId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          stokBaru,
          keterangan: keteranganStok || (modeStok === 'tambah' ? `Penambahan stok (+${jumlah})` : 'Penyesuaian stok manual'),
        }),
      });

      if (res.status === 'success') {
        setPesanStokSukses('Stok berhasil diperbarui!');
        await mutate();
        setTimeout(() => {
          setProdukStok(null);
        }, 800);
      } else {
        setPesanStokError(res.pesan || 'Gagal memperbarui stok.');
      }
    } catch (err: any) {
      setPesanStokError(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setLoadingStok(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black italic text-primary">Manajemen Produk & Stok</h1>
          <p className="text-xs text-neutral-muted">
            Kelola katalog roti, perbarui stok harian, dan sesuaikan harga.
          </p>
        </div>

        <Link href="/admin/produk/tambah">
          <Button variant="primary" size="md" className="gap-2 shadow-sm">
            <Plus className="w-4 h-4" />
            <span>Tambah Produk Baru</span>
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
            placeholder="Cari nama produk..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-full border border-tertiary-dark text-xs focus:ring-1 focus:ring-primary focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCat(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 ${
                selectedCat === cat
                  ? 'bg-primary text-white'
                  : 'bg-tertiary text-neutral hover:bg-tertiary-dark'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Tabel Produk sesuai PRD SCR-11 */}
      <div className="bg-white rounded-3xl border border-tertiary-dark shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-tertiary border-b border-tertiary-dark text-primary uppercase tracking-wider font-bold">
              <tr>
                <th className="py-4 px-6">Foto & Nama Produk</th>
                <th className="py-4 px-4">Kategori</th>
                <th className="py-4 px-4">Harga</th>
                <th className="py-4 px-4">Stok Fisik</th>
                <th className="py-4 px-6 text-right">Aksi Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-tertiary-dark">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-neutral-muted">
                    Memuat data produk...
                  </td>
                </tr>
              ) : filteredProduk.length > 0 ? (
                filteredProduk.map((p: any) => {
                  const isMenipis = p.stok <= 5;
                  return (
                    <tr key={p.idProduk} className="hover:bg-tertiary/20 transition-colors">
                      <td className="py-3 px-6">
                        <div className="flex items-center gap-3">
                          <div className="relative w-12 h-12 rounded-xl bg-tertiary overflow-hidden shrink-0 border border-tertiary-dark">
                            {p.foto ? (
                              <Image
                                src={p.foto}
                                alt={p.namaProduk}
                                fill
                                unoptimized
                                className="object-cover"
                                sizes="48px"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xl">
                                🍞
                              </div>
                            )}
                          </div>
                          <div>
                            <span className="font-bold text-neutral text-sm block">
                              {p.namaProduk}
                            </span>
                            <span className="text-[11px] text-neutral-muted">
                              ID: #{p.idProduk}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-tertiary text-primary">
                          {p.kategori || 'Roti'}
                        </span>
                      </td>

                      <td className="py-3 px-4 font-bold text-neutral text-sm">
                        {formatRupiah(p.harga)}
                      </td>

                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => {
                            setProdukStok(p);
                            setModeStok('tambah');
                            setInputJumlahStok('');
                            setKeteranganStok('');
                            setPesanStokError('');
                            setPesanStokSukses('');
                          }}
                          className="inline-flex items-center gap-1.5 group cursor-pointer focus:outline-none"
                          title="Klik untuk Tambah / Sesuaikan Stok"
                        >
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all group-hover:scale-105 flex items-center gap-1 shadow-sm ${
                              isMenipis
                                ? 'bg-rose-100 text-rose-700 border border-rose-300 group-hover:bg-rose-200'
                                : 'bg-emerald-100 text-emerald-700 border border-emerald-300 group-hover:bg-emerald-200'
                            }`}
                          >
                            <span>{p.stok} buah</span>
                            <Plus className="w-3 h-3 text-current opacity-70 group-hover:opacity-100" />
                          </span>
                        </button>
                      </td>

                      <td className="py-3 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Tambah / Sesuaikan Stok */}
                          <button
                            type="button"
                            onClick={() => {
                              setProdukStok(p);
                              setModeStok('tambah');
                              setInputJumlahStok('');
                              setKeteranganStok('');
                              setPesanStokError('');
                              setPesanStokSukses('');
                            }}
                            className="p-2 rounded-xl text-neutral hover:bg-tertiary hover:text-primary transition-colors"
                            title="Tambah / Sesuaikan Stok Fisik"
                          >
                            <PackagePlus className="w-4 h-4" />
                          </button>

                          {/* Ubah Data Produk */}
                          <Link href={`/admin/produk/${p.idProduk}/ubah`}>
                            <button
                              className="p-2 rounded-xl text-neutral hover:bg-tertiary hover:text-primary transition-colors"
                              title="Ubah Data Produk"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          </Link>

                          {/* Ubah Harga Produk */}
                          <Link href={`/admin/produk/${p.idProduk}/harga`}>
                            <button
                              className="p-2 rounded-xl text-neutral hover:bg-tertiary hover:text-primary transition-colors"
                              title="Ubah Harga & Riwayat"
                            >
                              <DollarSign className="w-4 h-4" />
                            </button>
                          </Link>

                          {/* Hapus Produk (Khusus Owner sesuai PRD) */}
                          {user?.peran === 'Owner' && (
                            <button
                              onClick={() => setProdukHapus(p)}
                              className="p-2 rounded-xl text-neutral hover:bg-rose-100 hover:text-rose-600 transition-colors"
                              title="Hapus / Nonaktifkan Produk (Owner)"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-neutral-muted">
                    Tidak ada produk yang cocok dengan pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Konfirmasi Hapus Produk */}
      <Modal
        isOpen={!!produkHapus}
        onClose={() => setProdukHapus(null)}
        title="Konfirmasi Hapus Produk"
      >
        <div className="space-y-4">
          <p className="text-sm text-neutral/80">
            Apakah Anda yakin ingin menonaktifkan produk{' '}
            <strong className="text-primary">{produkHapus?.namaProduk}</strong> dari katalog?
          </p>
          <p className="text-xs text-neutral-muted">
            Tindakan ini akan mengubah status produk menjadi nonaktif dan menyembunyikannya dari
            katalog publik.
          </p>

          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              size="md"
              className="flex-1"
              onClick={() => setProdukHapus(null)}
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

      {/* Modal Tambah / Sesuaikan Stok */}
      <Modal
        isOpen={!!produkStok}
        onClose={() => setProdukStok(null)}
        title="Kelola & Tambah Stok Produk"
      >
        <div className="space-y-4">
          <div className="p-3.5 bg-tertiary/50 rounded-2xl border border-tertiary-dark flex items-center justify-between">
            <div>
              <span className="font-bold text-sm text-primary block">{produkStok?.namaProduk}</span>
              <span className="text-xs text-neutral-muted">ID Produk: #{produkStok?.idProduk}</span>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-neutral-muted block">Stok Saat Ini</span>
              <span className="text-base font-black text-neutral">{produkStok?.stok ?? 0} buah</span>
            </div>
          </div>

          {/* Mode Penyesuaian */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => { setModeStok('tambah'); setInputJumlahStok(''); }}
              className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                modeStok === 'tambah'
                  ? 'bg-primary text-white border-primary shadow-sm'
                  : 'bg-tertiary text-neutral border-tertiary-dark'
              }`}
            >
              + Tambah Jumlah Stok
            </button>
            <button
              type="button"
              onClick={() => { setModeStok('atur'); setInputJumlahStok(produkStok?.stok ?? 0); }}
              className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                modeStok === 'atur'
                  ? 'bg-primary text-white border-primary shadow-sm'
                  : 'bg-tertiary text-neutral border-tertiary-dark'
              }`}
            >
              Atur Ulang Total Stok
            </button>
          </div>

          <div>
            <label className="text-xs font-bold text-neutral block mb-1">
              {modeStok === 'tambah' ? 'Jumlah Stok Tambahan (Buah) *' : 'Jumlah Stok Fisik Baru (Buah) *'}
            </label>
            <input
              type="number"
              min={modeStok === 'tambah' ? 1 : 0}
              placeholder={modeStok === 'tambah' ? 'Contoh: 10' : 'Contoh: 30'}
              value={inputJumlahStok}
              onChange={(e) => setInputJumlahStok(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-tertiary-dark text-sm font-bold focus:ring-1 focus:ring-primary focus:outline-none"
            />
            {modeStok === 'tambah' && inputJumlahStok && Number(inputJumlahStok) > 0 && (
              <p className="text-[11px] text-emerald-600 font-semibold mt-1">
                Stok akhir akan menjadi: {(Number(produkStok?.stok) || 0) + Number(inputJumlahStok)} buah
              </p>
            )}
          </div>

          <div>
            <label className="text-xs font-bold text-neutral block mb-1">
              Keterangan / Alasan (Opsional)
            </label>
            <input
              type="text"
              placeholder="Contoh: Produksi pagi, restock harian, atau koreksi fisik"
              value={keteranganStok}
              onChange={(e) => setKeteranganStok(e.target.value)}
              className="w-full px-4 py-2 rounded-xl border border-tertiary-dark text-xs focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>

          {pesanStokError && (
            <p className="text-xs font-bold text-rose-600 bg-rose-50 p-2.5 rounded-xl border border-rose-200">
              {pesanStokError}
            </p>
          )}

          {pesanStokSukses && (
            <p className="text-xs font-bold text-emerald-600 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
              {pesanStokSukses}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              size="md"
              className="flex-1"
              onClick={() => setProdukStok(null)}
            >
              Batal
            </Button>
            <Button
              variant="primary"
              size="md"
              className="flex-1"
              disabled={loadingStok}
              onClick={handleSimpanStok}
            >
              {loadingStok ? 'Menyimpan...' : 'Simpan Stok'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}