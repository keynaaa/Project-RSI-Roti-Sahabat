'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import useSWR from 'swr';
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight, Store, Truck, AlertTriangle, Wallet } from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';
import { useAuthStore } from '@/store/useAuthStore';
import { formatRupiah, hanyaAngka } from '@/lib/utils';
import { apiRequest, fetcher } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { StickyErrorBanner } from '@/components/ui/StickyErrorBanner';

export default function KeranjangPage() {
  const router = useRouter();
  const { user, hasHydrated } = useAuthStore();
  const {
    items,
    kurangiItem,
    ubahKuantitas,
    perbaruiStokItem,
    hapusItem,
    kosongkanKeranjang,
    hitungTotal,
  } = useCartStore();

  const [metodeSerah, setMetodeSerah] = useState<'Ambil di toko' | 'Kirim'>('Ambil di toko');
  const [metodePembayaran, setMetodePembayaran] = useState<string>('Transfer Bank');

  // Form penerima jika kirim
  const [namaPenerima, setNamaPenerima] = useState('');
  const [teleponPenerima, setTeleponPenerima] = useState('');
  const [alamatLengkap, setAlamatLengkap] = useState('');
  const [kotaTujuan, setKotaTujuan] = useState('Kebumen');
  const [catatan, setCatatan] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorPesan, setErrorPesan] = useState('');

  useEffect(() => {
    if (hasHydrated && !user) {
      router.replace('/login?redirect=/keranjang');
    }
  }, [hasHydrated, user, router]);

  const { data: profilUser } = useSWR<any>(user ? '/api/profil' : null, fetcher);
  const { data: daftarMetode } = useSWR<any[]>(user ? '/api/metode-pembayaran' : null, fetcher);

  const cekKey =
    user && items.length > 0
      ? `/api/keranjang/cek?v=${items.map((i) => `${i.idVarian}:${i.kuantitas}`).join(',')}`
      : null;

  const { data: cekStokData, mutate: mutateCekStok } = useSWR<any>(
    cekKey,
    async () => {
      const res = await apiRequest('/api/keranjang/cek', {
        method: 'POST',
        body: JSON.stringify({
          items: items.map((i) => ({
            idVarian: Number(i.idVarian || i.idProduk),
            qty: Number(i.kuantitas),
          })),
        }),
      });
      return res.data;
    },
    { refreshInterval: 5000, revalidateOnFocus: true }
  );

  useEffect(() => {
    if (!cekStokData?.items) return;
    const mapBaru: Record<number, number> = {};
    for (const s of cekStokData.items) {
      mapBaru[Number(s.idVarian)] = Number(s.stokTersedia);
    }
    perbaruiStokItem(mapBaru);
  }, [cekStokData, perbaruiStokItem]);

  const stokInfoMap = useMemo(() => {
    const map = new Map<number, any>();
    if (cekStokData?.items) {
      for (const s of cekStokData.items) {
        map.set(Number(s.idVarian), s);
      }
    }
    return map;
  }, [cekStokData]);

  const itemBermasalah = useMemo(() => {
    return items
      .map((item) => {
        const info = stokInfoMap.get(Number(item.idVarian || item.idProduk));
        const stokToko = info ? Number(info.stokTersedia) : Number(item.stokTersedia ?? 0);
        const habis = stokToko <= 0;
        const kurang = !habis && item.kuantitas > stokToko;
        return { item, stokToko, habis, kurang };
      })
      .filter((x) => x.habis || x.kurang);
  }, [items, stokInfoMap]);

  const adaStokBermasalah = itemBermasalah.length > 0;
  const errorSnapshotRef = useRef<string | null>(null);
  const formSnapshot = JSON.stringify({
    items: items.map((i) => `${i.idVarian}:${i.kuantitas}`),
    metodeSerah,
    namaPenerima,
    teleponPenerima,
    alamatLengkap,
    kotaTujuan,
    metodePembayaran,
  });

  useEffect(() => {
    if (!errorPesan) {
      errorSnapshotRef.current = null;
      return;
    }

    if (errorPesan.includes('produk bermasalah') || errorPesan.includes('melebihi stok')) {
      if (!adaStokBermasalah) setErrorPesan('');
      return;
    }

    if (errorPesan.includes('nama penerima')) {
      if (
        metodeSerah !== 'Kirim' ||
        (namaPenerima.trim() && teleponPenerima.trim() && alamatLengkap.trim())
      ) {
        setErrorPesan('');
      }
      return;
    }

    if (errorPesan.includes('WhatsApp')) {
      if (metodeSerah !== 'Kirim' || /^\d{8,20}$/.test(teleponPenerima.trim())) {
        setErrorPesan('');
      }
      return;
    }

    if (errorSnapshotRef.current === null) {
      errorSnapshotRef.current = formSnapshot;
      return;
    }

    if (errorSnapshotRef.current !== formSnapshot) {
      setErrorPesan('');
    }
  }, [
    errorPesan,
    adaStokBermasalah,
    metodeSerah,
    namaPenerima,
    teleponPenerima,
    alamatLengkap,
    formSnapshot,
  ]);

  useEffect(() => {
    if (profilUser) {
      setNamaPenerima((prev) => prev || profilUser.namaLengkap || '');
      setTeleponPenerima((prev) => prev || hanyaAngka(profilUser.noTelp || ''));
    }
  }, [profilUser]);

  useEffect(() => {
    if (daftarMetode && daftarMetode.length > 0) {
      setMetodePembayaran((prev) =>
        daftarMetode.some((m) => m.Nama_Metode === prev) ? prev : daftarMetode[0].Nama_Metode
      );
    }
  }, [daftarMetode]);

  const total = hitungTotal();

  if (!hasHydrated || !user) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-bold text-neutral-muted">
          Memverifikasi akun pelanggan...
        </span>
      </div>
    );
  }

  const handleBukaKonfirmasi = () => {
    setErrorPesan('');
    if (items.length === 0) return;

    if (adaStokBermasalah) {
      setErrorPesan(
        'Beberapa produk di keranjang habis atau jumlahnya melebihi stok toko saat ini. Sesuaikan atau hapus produk bermasalah terlebih dahulu sebelum checkout.'
      );
      return;
    }

    if (metodeSerah === 'Kirim') {
      if (!namaPenerima.trim() || !teleponPenerima.trim() || !alamatLengkap.trim()) {
        setErrorPesan('Harap lengkapi nama penerima, nomor telepon, dan alamat pengiriman!');
        return;
      }
      if (!/^\d{8,20}$/.test(teleponPenerima.trim())) {
        setErrorPesan('Nomor WhatsApp/HP wajib berupa angka (8–20 digit)!');
        return;
      }
    }

    setIsModalOpen(true);
  };

  const handleBuatPesanan = async () => {
    setIsLoading(true);
    setErrorPesan('');

    try {
      const payload = {
        metode: metodeSerah === 'Ambil di toko' ? 'AmbilDiToko' : 'Kirim',
        metodePembayaran,
        items: items.map((i) => ({
          idVarian: Number(i.idVarian || i.idProduk),
          qty: Number(i.kuantitas),
        })),
        ...(metodeSerah === 'Kirim'
          ? {
              namaPenerima: namaPenerima.trim() || 'Pelanggan',
              telepon: teleponPenerima.trim(),
              alamat: alamatLengkap.trim() || '-',
              kota: kotaTujuan.trim() || 'Kebumen',
            }
          : {}),
        catatan: catatan.trim() || undefined,
      };

      const res = await apiRequest('/api/pesanan', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (res.status === 'success' && res.data) {
        kosongkanKeranjang();
        setIsModalOpen(false);
        router.push(`/pesanan/${res.data.idPesanan}`);
      } else {
        setErrorPesan(res.pesan || 'Gagal membuat pesanan');
      }
    } catch (err: any) {
      setErrorPesan(err.message || 'Terjadi kesalahan sistem saat memproses pesanan.');
      setIsModalOpen(false);
      mutateCekStok();
    } finally {
      setIsLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-6">
        <div className="w-24 h-24 mx-auto rounded-full bg-tertiary flex items-center justify-center text-4xl">
          🍞
        </div>
        <h2 className="text-3xl font-black italic text-primary">Keranjang Belanja Kosong</h2>
        <p className="text-sm text-neutral-muted max-w-sm mx-auto">
          Anda belum memilih roti lezat apa pun. Jelajahi katalog kami dan temukan roti favorit
          Anda!
        </p>
        <Link href="/katalog">
          <Button variant="primary" size="lg" className="gap-2">
            <ShoppingBag className="w-5 h-5" />
            <span>Mulai Belanja</span>
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="space-y-1">
        <h1 className="text-3xl font-black italic text-primary">Keranjang Belanja</h1>
        <p className="text-sm text-neutral-muted">
          Periksa item pesanan Anda sebelum meneruskan pemesanan via WhatsApp toko.
        </p>
      </div>

      <StickyErrorBanner message={errorPesan} onClose={() => setErrorPesan('')} />

      {adaStokBermasalah && (
        <div
          role="alert"
          className="sticky top-20 sm:top-24 z-30 p-4 rounded-2xl bg-amber-50/95 backdrop-blur-sm border border-amber-300 text-amber-900 text-xs sm:text-sm space-y-2 shadow-md"
        >
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>Perhatian Ketersediaan Stok di Toko</span>
          </div>
          <ul className="list-disc pl-5 space-y-1 text-xs">
            {itemBermasalah.map(({ item, stokToko, habis }) => (
              <li key={item.idVarian}>
                <strong>{item.namaProduk}</strong>:{' '}
                {habis ? (
                  <span className="text-rose-700 font-semibold">
                    Stok di toko sudah habis — produk tidak dapat di-checkout (silakan hapus dari keranjang atau pilih produk lain).
                  </span>
                ) : (
                  <span>
                    Stok di toko tersisa <strong>{stokToko} buah</strong>, lebih sedikit dari jumlah di keranjang Anda (<strong>{item.kuantitas} buah</strong>).
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Kolom Kiri: Daftar Item */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => {
            const info = stokInfoMap.get(Number(item.idVarian || item.idProduk));
            const stokToko = info ? Number(info.stokTersedia) : Number(item.stokTersedia ?? 0);
            const isHabis = stokToko <= 0;
            const isKurang = !isHabis && item.kuantitas > stokToko;

            return (
              <div
                key={item.idVarian}
                className={`p-4 sm:p-5 rounded-3xl border space-y-3 hover:shadow-sm transition-shadow ${
                  isHabis
                    ? 'bg-rose-50/70 border-rose-300'
                    : isKurang
                    ? 'bg-amber-50/70 border-amber-300'
                    : 'bg-tertiary/40 border-tertiary-dark'
                }`}
              >
                <div className="flex items-center gap-4">
                  {/* Foto Item */}
                  <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-tertiary overflow-hidden shrink-0 border border-tertiary-dark">
                    {item.foto ? (
                      <Image
                        src={item.foto}
                        alt={item.namaProduk}
                        fill
                        unoptimized
                        className="object-cover"
                        sizes="96px"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-3xl">🍞</div>
                    )}
                  </div>

                  {/* Info Item */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-primary italic text-base sm:text-lg truncate">
                      {item.namaProduk}
                    </h3>
                    <p className="text-xs text-neutral-muted">
                      Harga: <strong className="text-neutral">{formatRupiah(item.harga)}</strong>
                    </p>
                    <p
                      className={`text-[11px] font-semibold mt-0.5 ${
                        isHabis ? 'text-rose-600' : isKurang ? 'text-amber-700' : 'text-emerald-700'
                      }`}
                    >
                      {isHabis ? 'Stok di toko: Habis' : `Stok tersedia di toko: ${stokToko} buah`}
                    </p>
                    <p className="text-sm font-black text-neutral mt-1">
                      Subtotal: {formatRupiah(item.harga * item.kuantitas)}
                    </p>
                  </div>

                  {/* Stepper & Hapus */}
                  <div className="flex flex-col sm:flex-row items-center gap-3">
                    <div className="flex items-center border border-tertiary-dark rounded-full bg-white p-1">
                      <button
                        onClick={() => kurangiItem(item.idVarian)}
                        className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-tertiary text-neutral"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-bold text-neutral">
                        {item.kuantitas}
                      </span>
                      <button
                        onClick={() => ubahKuantitas(item.idVarian, item.kuantitas + 1, stokToko)}
                        disabled={isHabis || item.kuantitas >= stokToko}
                        className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-tertiary text-neutral disabled:opacity-30"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      onClick={() => hapusItem(item.idVarian)}
                      className="p-2 text-neutral-muted hover:text-rose-600 transition-colors"
                      title="Hapus Item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isHabis && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-rose-100/80 border border-rose-200 text-rose-800 text-xs">
                    <span className="font-semibold">
                      Stok di toko habis — produk ini tidak dapat di-checkout (hapus atau pilih produk lain).
                    </span>
                    <div className="flex items-center gap-3">
                      <Link href="/katalog" className="font-bold underline text-primary hover:opacity-80">
                        Pilih Produk Lain
                      </Link>
                      <button
                        type="button"
                        onClick={() => hapusItem(item.idVarian)}
                        className="font-bold underline hover:text-rose-950"
                      >
                        Hapus Produk
                      </button>
                    </div>
                  </div>
                )}

                {isKurang && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-100/80 border border-amber-200 text-amber-900 text-xs">
                    <span className="font-semibold">
                      Stok toko hanya {stokToko} buah (kurang dari {item.kuantitas} buah di keranjang).
                    </span>
                    <button
                      type="button"
                      onClick={() => ubahKuantitas(item.idVarian, stokToko, stokToko)}
                      className="px-2.5 py-1 rounded-full bg-primary text-white font-bold hover:opacity-90"
                    >
                      Sesuaikan ke {stokToko} buah
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          <div className="flex justify-between items-center pt-2">
            <Link
              href="/katalog"
              className="text-sm font-bold text-primary hover:underline flex items-center gap-1"
            >
              <span>+ Tambah Produk Lainnya</span>
            </Link>
            <button
              onClick={kosongkanKeranjang}
              className="text-xs text-rose-600 hover:underline font-semibold"
            >
              Kosongkan Keranjang
            </button>
          </div>
        </div>

        {/* Kolom Kanan: Ringkasan & Form Pengiriman */}
        <div className="p-6 rounded-3xl bg-white border border-tertiary-dark shadow-sm space-y-6">
          <h3 className="text-xl font-bold italic text-primary">Ringkasan Pesanan</h3>

          {/* Opsi Metode Serah Terima */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-neutral-muted uppercase tracking-wider block">
              Metode Serah Terima:
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMetodeSerah('Ambil di toko')}
                className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all ${
                  metodeSerah === 'Ambil di toko'
                    ? 'border-primary bg-tertiary text-primary shadow-sm'
                    : 'border-tertiary-dark hover:bg-tertiary/40 text-neutral'
                }`}
              >
                <Store className="w-4 h-4" />
                <span>Ambil di Toko</span>
              </button>

              <button
                type="button"
                onClick={() => setMetodeSerah('Kirim')}
                className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all ${
                  metodeSerah === 'Kirim'
                    ? 'border-primary bg-tertiary text-primary shadow-sm'
                    : 'border-tertiary-dark hover:bg-tertiary/40 text-neutral'
                }`}
              >
                <Truck className="w-4 h-4" />
                <span>Kirim Kurir</span>
              </button>
            </div>
          </div>

          {/* Form Penerima jika Kirim */}
          {metodeSerah === 'Kirim' && (
            <div className="p-4 rounded-2xl bg-tertiary/40 border border-tertiary-dark space-y-3 animate-in fade-in">
              <h4 className="text-xs font-bold text-primary uppercase tracking-wider">
                Data Penerima Pengiriman:
              </h4>
              <div>
                <label className="text-[11px] font-semibold text-neutral-muted block mb-1">
                  Nama Penerima *
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Budi Santoso"
                  value={namaPenerima}
                  onChange={(e) => setNamaPenerima(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-tertiary-dark text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-neutral-muted block mb-1">
                  Nomor WhatsApp/HP *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={20}
                  placeholder="Contoh: 08123456789"
                  value={teleponPenerima}
                  onChange={(e) => setTeleponPenerima(hanyaAngka(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-tertiary-dark text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-neutral-muted block mb-1">
                  Alamat Lengkap *
                </label>
                <textarea
                  placeholder="Jalan, nomor rumah, RT/RW, kelurahan/kecamatan..."
                  rows={2}
                  value={alamatLengkap}
                  onChange={(e) => setAlamatLengkap(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-tertiary-dark text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-neutral-muted block mb-1">
                  Kota / Kabupaten
                </label>
                <input
                  type="text"
                  value={kotaTujuan}
                  onChange={(e) => setKotaTujuan(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-tertiary-dark text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Catatan Tambahan */}
          <div>
            <label className="text-[11px] font-semibold text-neutral-muted block mb-1">
              Catatan Pesanan (Opsional)
            </label>
            <input
              type="text"
              placeholder="Contoh: bungkus kardus, tanpa pita..."
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-tertiary-dark text-xs focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>

          {/* Pilihan Metode Pembayaran */}
          <div>
            <label className="text-[11px] font-semibold text-neutral-muted flex items-center gap-1 mb-1">
              <Wallet className="w-3.5 h-3.5 text-primary" />
              <span>Metode Pembayaran</span>
            </label>
            <select
              value={metodePembayaran}
              onChange={(e) => setMetodePembayaran(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-tertiary-dark text-xs font-semibold text-neutral focus:ring-1 focus:ring-primary focus:outline-none"
            >
              {daftarMetode && daftarMetode.length > 0 ? (
                daftarMetode.map((m) => (
                  <option key={m.Id_Metode} value={m.Nama_Metode}>
                    {m.Nama_Metode}
                  </option>
                ))
              ) : (
                <>
                  <option value="Transfer Bank">Transfer Bank</option>
                  <option value="Tunai">Tunai (Bayar di Toko)</option>
                  <option value="QRIS">QRIS</option>
                </>
              )}
            </select>
          </div>

          {/* Rincian Total */}
          <div className="border-t border-tertiary-dark pt-4 space-y-2">
            <div className="flex justify-between text-xs text-neutral-muted">
              <span>Subtotal Produk</span>
              <span>{formatRupiah(total)}</span>
            </div>
            {metodeSerah === 'Kirim' && (
              <div className="flex justify-between text-xs text-neutral-muted">
                <span>Ongkos Kirim</span>
                <span className="italic text-primary font-medium">
                  Dikonfirmasi via WhatsApp
                </span>
              </div>
            )}
            <div className="flex justify-between text-base font-black text-neutral pt-2 border-t border-dashed border-tertiary-dark">
              <span>Estimasi Total</span>
              <span className="text-primary text-xl font-black">{formatRupiah(total)}</span>
            </div>
            <p className="text-[11px] text-neutral-muted italic">
              * Pembayaran dilakukan di luar sistem secara langsung atau via transfer saat
              konfirmasi pesanan.
            </p>
          </div>

          <Button
            variant="primary"
            size="lg"
            className="w-full gap-2 shadow-md"
            disabled={adaStokBermasalah || isLoading}
            onClick={handleBukaKonfirmasi}
          >
            <span>{adaStokBermasalah ? 'Sesuaikan Stok untuk Checkout' : 'Buat Pesanan'}</span>
            <ArrowRight className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Modal Dialog Konfirmasi Pesanan */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Konfirmasi Pesanan Anda"
      >
        <div className="space-y-4">
          <p className="text-sm text-neutral-muted">
            Pesanan Anda akan disimpan dan diteruskan terstruktur ke akun WhatsApp Toko Roti Sahabat.
          </p>

          <div className="p-4 rounded-2xl bg-tertiary/60 border border-tertiary-dark space-y-2 text-xs">
            <div className="flex justify-between">
              <strong>Metode:</strong>
              <span>{metodeSerah}</span>
            </div>
            <div className="flex justify-between">
              <strong>Pembayaran:</strong>
              <span>{metodePembayaran}</span>
            </div>
            {metodeSerah === 'Kirim' && (
              <>
                <div className="flex justify-between">
                  <strong>Penerima:</strong>
                  <span>{namaPenerima} ({teleponPenerima})</span>
                </div>
                <div className="flex justify-between">
                  <strong>Tujuan:</strong>
                  <span className="text-right max-w-[200px] truncate">{alamatLengkap}, {kotaTujuan}</span>
                </div>
              </>
            )}
            <div className="flex justify-between pt-2 border-t border-tertiary-dark font-bold text-sm text-primary">
              <span>Estimasi Total:</span>
              <span>{formatRupiah(total)}</span>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              size="md"
              className="flex-1"
              onClick={() => setIsModalOpen(false)}
            >
              Kembali Periksa
            </Button>
            <Button
              variant="primary"
              size="md"
              className="flex-1"
              disabled={isLoading}
              onClick={handleBuatPesanan}
            >
              {isLoading ? 'Menyimpan...' : 'Ya, Konfirmasi'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}