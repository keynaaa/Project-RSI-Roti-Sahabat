'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import useSWR from 'swr';
import Image from 'next/image';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Printer,
  CheckCircle2,
  Truck,
  Store,
fe/migrasi-project-lama
  Eye,
  UploadCloud,
  Loader2,
  X,
  ExternalLink,
 main
} from 'lucide-react';
import { fetcher, apiRequest, uploadGambar } from '@/lib/api';
import { formatRupiah, hanyaAngka, isPembayaranTunai } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { StickyErrorBanner } from '@/components/ui/StickyErrorBanner';
import { StrukTransaksi } from '@/components/kasir/StrukTransaksi';

interface KasirItem {
  idProduk: number;
  idVarian: number;
  namaProduk: string;
  harga: number;
  kuantitas: number;
  stokTersedia: number;
}

function KasirPOSContent() {
  const searchParams = useSearchParams();
  const idPesananParam = searchParams.get('idPesanan');

  // Master Data
  const { data: rawProduk } = useSWR<any>('/api/admin/produk', fetcher);
  const produkList: any[] = Array.isArray(rawProduk) ? rawProduk : (rawProduk?.items || []);
  const { data: rawMetodeList } = useSWR<any[]>('/api/admin/metode-pembayaran', fetcher);
  const metodeList = React.useMemo(() => {
    if (!rawMetodeList || !Array.isArray(rawMetodeList)) return [];
    const seen = new Set<string>();
    return rawMetodeList.filter((m) => {
      const key = (m.Nama_Metode || '').trim().toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [rawMetodeList]);
  const { data: kurirList } = useSWR<any[]>('/api/admin/kurir', fetcher);

  // Jika diproses dari pesanan masuk
  const { data: pesananData, mutate: mutatePesanan } = useSWR<any>(
    idPesananParam ? `/api/pesanan/${idPesananParam}` : null,
    fetcher
  );

  const [searchProduk, setSearchProduk] = useState('');
  const [kasirItems, setKasirItems] = useState<KasirItem[]>([]);
  const [sumber, setSumber] = useState<'Manual' | 'Dari pesanan'>(
    idPesananParam ? 'Dari pesanan' : 'Manual'
  );

  // Serah Terima & Shipping
  const [metodeSerah, setMetodeSerah] = useState<'Ambil di toko' | 'Kirim'>('Ambil di toko');
  const [namaPenerima, setNamaPenerima] = useState('');
  const [teleponPenerima, setTeleponPenerima] = useState('');
  const [alamatTujuan, setAlamatTujuan] = useState('');
  const [kotaTujuan, setKotaTujuan] = useState('Kebumen');
  const [idKurir, setIdKurir] = useState<number>(1);
  const [ongkir, setOngkir] = useState<number>(0);

  // Diskon
  const [jenisDiskon, setJenisDiskon] = useState<'Tanpa' | 'Nominal' | 'Persen'>('Tanpa');
  const [nilaiDiskon, setNilaiDiskon] = useState<number>(0);

  // Pembayaran
  const [idMetode, setIdMetode] = useState<number>(3);
  const [nominalBayar, setNominalBayar] = useState<number | string>('');
  const [buktiPembayaran, setBuktiPembayaran] = useState<string>('');
  const [uploadingBukti, setUploadingBukti] = useState<boolean>(false);
  const [pesanUploadBukti, setPesanUploadBukti] = useState<string>('');
  const [errorUploadBukti, setErrorUploadBukti] = useState<boolean>(false);
  const buktiInputRef = useRef<HTMLInputElement | null>(null);
  const sudahSyncMetodeRef = useRef<string | null>(null);
  const errorInputSnapshotRef = useRef<string | null>(null);

  // Sinkronkan metode pembayaran: ikuti pilihan pelanggan pada pesanan masuk, atau default ke Tunai
  useEffect(() => {
    if (!metodeList || metodeList.length === 0) return;
    if (idPesananParam && !pesananData) return;

    const syncKey = idPesananParam ? `pesanan-${idPesananParam}` : 'manual';
    if (sudahSyncMetodeRef.current === syncKey) return;

    let metodeDipilih: any = null;
    const targetMetode = pesananData?.metodePembayaran?.trim().toLowerCase();

    if (idPesananParam && targetMetode) {
      metodeDipilih =
        metodeList.find((m: any) => (m.Nama_Metode || '').trim().toLowerCase() === targetMetode) ||
        metodeList.find((m: any) => {
          const nama = (m.Nama_Metode || '').trim().toLowerCase();
          return nama.includes(targetMetode) || targetMetode.includes(nama);
        });
    }

    if (!metodeDipilih) {
      metodeDipilih =
        metodeList.find((m: any) => m.Nama_Metode?.toLowerCase().includes('tunai')) ||
        metodeList[0];
    }

    if (metodeDipilih) {
      setIdMetode(Number(metodeDipilih.Id_Metode || metodeDipilih.idMetode));
      sudahSyncMetodeRef.current = syncKey;
    }
  }, [metodeList, pesananData, idPesananParam]);

  // Sinkronkan layanan kurir default saat daftar kurir dimuat
  useEffect(() => {
    if (!kurirList || kurirList.length === 0) return;
    const validIds = kurirList.map((k: any) => Number(k.idKurir ?? k.Id_Kurir));
    if (!validIds.includes(Number(idKurir))) {
      setIdKurir(validIds[0]);
    }
  }, [kurirList, idKurir]);

  // Status & Modal Struk
  const [loadingSimpan, setLoadingSimpan] = useState(false);
  const [errorPesan, setErrorPesan] = useState('');
  const [strukModalOpen, setStrukModalOpen] = useState(false);
  const [buktiBayarModalOpen, setBuktiBayarModalOpen] = useState(false);
  const [buktiBayarUrl, setBuktiBayarUrl] = useState('');
  const [uploadingBukti, setUploadingBukti] = useState(false);
  const [uploadBuktiError, setUploadBuktiError] = useState('');
  const [hasilTransaksi, setHasilTransaksi] = useState<any>(null);

  // Isi kasir otomatis jika idPesanan diberikan
  useEffect(() => {
    if (pesananData && idPesananParam) {
      setSumber('Dari pesanan');
      setMetodeSerah(pesananData.jenisPesanan || 'Ambil di toko');
      setNamaPenerima(pesananData.namaPenerima || '');
      setTeleponPenerima(hanyaAngka(pesananData.teleponPenerima || pesananData.telepon || ''));
      setAlamatTujuan(pesananData.alamatTujuan || '');
      setKotaTujuan(pesananData.kotaTujuan || pesananData.kota || 'Kebumen');
      setBuktiBayarUrl(pesananData.buktiPembayaran || '');
      if (Number(pesananData.biayaPengiriman) > 0) {
        setOngkir(Number(pesananData.biayaPengiriman));
      }

      if (pesananData.status === 'Kedaluwarsa') {
        setErrorPesan(
          `Pesanan #${pesananData.kodePesanan || idPesananParam} sudah kedaluwarsa (melebihi 1 jam tanpa konfirmasi), sehingga stok reservasi telah dikembalikan ke toko.`
        );
      }

      if (pesananData.items) {
        const mapped: KasirItem[] = pesananData.items.map((i: any) => ({
          idProduk: i.idProduk,
          idVarian: i.idVarian,
          namaProduk: i.namaProduk,
          harga: i.harga,
          kuantitas: i.kuantitas,
          stokTersedia: 99,
        }));
        setKasirItems(mapped);
      }
    }
  }, [pesananData, idPesananParam]);

  // Sinkronkan stokTersedia item kasir mengikuti data produk terbaru tanpa mereset kuantitas
  useEffect(() => {
    if (!produkList || produkList.length === 0) return;
    setKasirItems((prev) => {
      if (prev.length === 0) return prev;
      let berubah = false;
      const next = prev.map((item) => {
        const produkCocok = produkList.find(
          (p: any) => Number(p.idVarian || p.idProduk) === Number(item.idVarian || item.idProduk)
        );
        if (!produkCocok || produkCocok.stok === undefined || produkCocok.stok === null) {
          return item;
        }
        const reservedItem = pesananData?.items?.find(
          (pi: any) => Number(pi.idVarian || pi.idProduk) === Number(item.idVarian || item.idProduk)
        );
        const stokReservasi =
          idPesananParam && pesananData?.status === 'Baru' && reservedItem
            ? Number(reservedItem.kuantitas || 0)
            : 0;
        const maxStok = Math.max(0, Number(produkCocok.stok) + stokReservasi);
        if (item.stokTersedia !== maxStok) {
          berubah = true;
          return { ...item, stokTersedia: maxStok };
        }
        return item;
      });
      return berubah ? next : prev;
    });
  }, [produkList, pesananData, idPesananParam]);

  // Kalkulasi Total
  const subtotal = kasirItems.reduce((acc, item) => acc + item.harga * item.kuantitas, 0);

  let potonganDiskon = 0;
  if (jenisDiskon === 'Nominal') {
    potonganDiskon = Math.min(subtotal, nilaiDiskon);
  } else if (jenisDiskon === 'Persen') {
    potonganDiskon = Math.round((subtotal * Math.min(100, nilaiDiskon)) / 100);
  }

  const grandTotal = Math.max(0, subtotal - potonganDiskon + (metodeSerah === 'Kirim' ? Number(ongkir) : 0));
  const bayarAngka = Number(nominalBayar) || 0;
  const kembalian = Math.max(0, bayarAngka - grandTotal);

  // Cek apakah metode pembayaran yang dipilih adalah Tunai atau QRIS/Transfer
  const selectedMetode = metodeList?.find(
    (m: any) => Number(m.Id_Metode || m.idMetode) === Number(idMetode)
  );
  const namaMetodeLower = selectedMetode?.Nama_Metode?.toLowerCase().trim() || '';
  const isTunai = selectedMetode
 fe/migrasi-project-lama
   
    ? namaMetodeLower.includes('tunai') || namaMetodeLower.includes('cash')
 main
    : Number(idMetode) === 1 || Number(idMetode) === 3;
  const perluBuktiPembayaran = selectedMetode
    ? namaMetodeLower.includes('qris') ||
      namaMetodeLower.includes('transfer') ||
      namaMetodeLower.includes('bank') ||
      namaMetodeLower.includes('digital')
    : Number(idMetode) === 2 || Number(idMetode) === 4;

  const inputSnapshot = JSON.stringify({
    items: kasirItems.map((i) => `${i.idVarian}:${i.kuantitas}`),
    idMetode,
    nominalBayar: String(nominalBayar),
    buktiPembayaran: perluBuktiPembayaran ? buktiPembayaran : '',
    metodeSerah,
    teleponPenerima,
    namaPenerima,
    alamatTujuan,
    kotaTujuan,
    ongkir,
    jenisDiskon,
    nilaiDiskon,
  });

  // Otomatis hilangkan pesan error ketika pengguna sudah memperbaiki penyebabnya
  useEffect(() => {
    if (!errorPesan) {
      errorInputSnapshotRef.current = null;
      return;
    }

    if (errorPesan.includes('sudah kedaluwarsa')) {
      return;
    }

    if (errorPesan.includes('Keranjang kasir masih kosong')) {
      if (kasirItems.length > 0) setErrorPesan('');
      return;
    }

    if (errorPesan.includes('ERR-KSR-01') || errorPesan.includes('Nominal pembayaran tunai kurang')) {
      if (!isTunai || (bayarAngka >= grandTotal && kasirItems.length > 0)) {
        setErrorPesan('');
      }
      return;
    }

    if (errorPesan.includes('ERR-PAY-02') || errorPesan.includes('Bukti pembayaran')) {
      if (!perluBuktiPembayaran || Boolean(buktiPembayaran)) {
        setErrorPesan('');
      }
      return;
    }

    if (errorPesan.includes('No. WhatsApp penerima')) {
      if (metodeSerah !== 'Kirim' || /^\d{8,20}$/.test(teleponPenerima.trim())) {
        setErrorPesan('');
      }
      return;
    }

    if (errorInputSnapshotRef.current === null) {
      errorInputSnapshotRef.current = inputSnapshot;
      return;
    }

    if (errorInputSnapshotRef.current !== inputSnapshot) {
      setErrorPesan('');
    }
  }, [
    errorPesan,
    kasirItems.length,
    isTunai,
    perluBuktiPembayaran,
    buktiPembayaran,
    bayarAngka,
    grandTotal,
    metodeSerah,
    teleponPenerima,
    inputSnapshot,
  ]);

  // Tambah item produk ke keranjang kasir
  const handleTambahItem = (p: any) => {
    const targetId = Number(p.idVarian || p.idProduk);
    const existing = kasirItems.find((i) => Number(i.idVarian || i.idProduk) === targetId);
    const maxStok = p.stok !== undefined && p.stok !== null ? Number(p.stok) : 999;

    if (existing) {
      if (existing.kuantitas < maxStok) {
        setKasirItems(
          kasirItems.map((i) =>
            Number(i.idVarian || i.idProduk) === targetId
              ? { ...i, kuantitas: i.kuantitas + 1 }
              : i
          )
        );
      } else {
        alert(`Stok produk ${p.namaProduk} hanya tersedia ${p.stok} buah!`);
      }
    } else {
      if (p.stok !== undefined && p.stok !== null && Number(p.stok) <= 0) {
        alert(`Stok produk ${p.namaProduk} habis!`);
        return;
      }
      setKasirItems([
        ...kasirItems,
        {
          idProduk: p.idProduk,
          idVarian: targetId,
          namaProduk: p.namaProduk,
          harga: p.harga,
          kuantitas: 1,
          stokTersedia: maxStok,
        },
      ]);
    }
  };

  const handleUploadBuktiPembayaran = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorUploadBukti(true);
      setPesanUploadBukti('Harap pilih file gambar (JPG, PNG, atau WEBP)');
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorUploadBukti(true);
      setPesanUploadBukti('Ukuran file maksimal 5 MB');
      e.target.value = '';
      return;
    }

    setUploadingBukti(true);
    setErrorUploadBukti(false);
    setPesanUploadBukti('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('jenis', 'bukti-pembayaran');

      const token = typeof window !== 'undefined' ? localStorage.getItem('token_auth') : null;
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers,
        body: formData,
      });

      const json = await res.json();
      if (res.ok && json.status === 'success') {
        setBuktiPembayaran(json.data.url);
        setErrorUploadBukti(false);
        setPesanUploadBukti('Bukti pembayaran berhasil diunggah!');
      } else {
        setErrorUploadBukti(true);
        setPesanUploadBukti(json.pesan || 'Gagal mengunggah bukti pembayaran');
      }
    } catch (err: any) {
      setErrorUploadBukti(true);
      setPesanUploadBukti(err.message || 'Gagal terhubung ke server upload');
    } finally {
      setUploadingBukti(false);
      e.target.value = '';
    }
  };

  const handleHapusBuktiPembayaran = () => {
    setBuktiPembayaran('');
    setPesanUploadBukti('');
    setErrorUploadBukti(false);
    if (buktiInputRef.current) {
      buktiInputRef.current.value = '';
    }
  };

  const handleSimpanTransaksi = async () => {
    setErrorPesan('');
    if (kasirItems.length === 0) {
      setErrorPesan('Keranjang kasir masih kosong!');
      return;
    }

    if (metodeSerah === 'Kirim' && !/^\d{8,20}$/.test(teleponPenerima.trim())) {
      setErrorPesan('No. WhatsApp penerima wajib diisi dengan angka (8–20 digit)!');
      return;
    }

    // Jika metode tunai
    if (isTunai && bayarAngka < grandTotal) {
      setErrorPesan('Nominal pembayaran tunai kurang dari total tagihan (ERR-KSR-01)!');
      return;
    }

    // Jika metode QRIS / Transfer Bank
    if (perluBuktiPembayaran && uploadingBukti) {
      setErrorPesan('Mohon tunggu hingga proses upload bukti pembayaran selesai.');
      return;
    }

    if (perluBuktiPembayaran && !buktiPembayaran) {
      setErrorPesan('Bukti pembayaran wajib diunggah untuk metode pembayaran QRIS atau Transfer Bank (ERR-PAY-02)!');
      return;
    }

    setLoadingSimpan(true);

    try {
      const payload: any = {
        idPesanan: idPesananParam ? Number(idPesananParam) : undefined,
        items: kasirItems.map((i) => ({
          idVarian: Number(i.idVarian || i.idProduk),
          qty: Number(i.kuantitas),
        })),
        idMetodePembayaran: Number(idMetode),
        uangDiterima: isTunai ? Number(bayarAngka) : Number(grandTotal),
        ...(perluBuktiPembayaran && buktiPembayaran ? { buktiPembayaran } : {}),
        tipeDiskon:
          jenisDiskon === 'Tanpa'
            ? 'tanpa'
            : jenisDiskon === 'Nominal'
            ? 'nominal'
            : 'persen',
        nilaiDiskon: jenisDiskon === 'Tanpa' ? 0 : Number(nilaiDiskon),
        kirim: metodeSerah === 'Kirim',
        buktiPembayaran: isTunai ? null : (buktiBayarUrl || null),
        ...(metodeSerah === 'Kirim'
          ? {
              ongkir: Number(ongkir) || 0,
              idKurir: Number(idKurir) || 1,
              namaPenerima: namaPenerima.trim() || 'Pelanggan',
              teleponPenerima: teleponPenerima.trim(),
              alamatPenerima: alamatTujuan.trim() || '-',
              kotaPenerima: kotaTujuan.trim() || 'Kebumen',
            }
          : {}),
      };

      const res = await apiRequest('/api/admin/transaksi', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (res.status === 'success' && res.data) {
        setHasilTransaksi({
          ...res.data,
          items: kasirItems.map((i) => ({
            namaProduk: i.namaProduk,
            kuantitas: Number(i.kuantitas || 1),
            harga: Number(i.harga || 0),
            subtotal: Number(i.harga || 0) * Number(i.kuantitas || 1),
          })),
          namaMetode:
            metodeList.find((m: any) => Number(m.Id_Metode || m.idMetode) === Number(idMetode))
              ?.Nama_Metode || 'Tunai',
          jumlahBeli: kasirItems.reduce((acc, i) => acc + Number(i.kuantitas || 1), 0),
          diskonRp: potonganDiskon,
          total: grandTotal,
          bayar: isTunai ? Number(bayarAngka) : Number(grandTotal),
          kembali: res.data.kembalian !== undefined ? res.data.kembalian : kembalian,
          buktiPembayaran:
            res.data.buktiPembayaran || (perluBuktiPembayaran ? buktiPembayaran : null),
          waktu: new Date(),
        });
        setStrukModalOpen(true);
      } else {
        setErrorPesan(res.pesan || 'Gagal menyimpan transaksi');
      }
    } catch (err: any) {
      setErrorPesan(err.message || 'Terjadi kesalahan sistem saat memproses transaksi kasir.');
    } finally {
      setLoadingSimpan(false);
    }
  };

  const handleTransaksiBaru = () => {
    setKasirItems([]);
    setNominalBayar('');
    handleHapusBuktiPembayaran();
    setNilaiDiskon(0);
    setJenisDiskon('Tanpa');
    setMetodeSerah('Ambil di toko');
    setNamaPenerima('');
    setTeleponPenerima('');
    setAlamatTujuan('');
    setKotaTujuan('Kebumen');
    setOngkir(0);
    setBuktiBayarUrl('');
    setUploadBuktiError('');
    sudahSyncMetodeRef.current = null;
    setHasilTransaksi(null);
    setStrukModalOpen(false);
  };

  const handleUploadBuktiKasir = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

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
      const endpoint = idPesananParam
        ? `/api/pesanan/${idPesananParam}/bukti-pembayaran`
        : '/api/admin/upload';
      const uploaded = await uploadGambar(endpoint, file);
      setBuktiBayarUrl(uploaded.url);
      if (idPesananParam) {
        await mutatePesanan();
      }
    } catch (err: any) {
      setUploadBuktiError(err.message || 'Gagal mengunggah bukti pembayaran.');
    } finally {
      setUploadingBukti(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-black italic text-primary">Kasir (POS) Toko</h1>
          <p className="text-xs text-neutral-muted">
            Pencatatan transaksi kasir dengan pengurangan stok otomatis dan cetak struk.
          </p>
        </div>

        {idPesananParam && (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-primary text-white">
            Memproses Pesanan #{idPesananParam}
          </span>
        )}
      </div>

      <StickyErrorBanner message={errorPesan} onClose={() => setErrorPesan('')} />

      {/* Layout 2 Panel Sesuai PRD SCR-09 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Panel Kiri (7 Kolom): Pencarian & Grid Produk */}
        <div className="lg:col-span-7 space-y-4">
          <div className="p-4 rounded-3xl bg-white border border-tertiary-dark space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
              <input
                type="text"
                placeholder="Ketik nama roti atau sentuh kartu untuk menambah..."
                value={searchProduk}
                onChange={(e) => setSearchProduk(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-full border border-tertiary-dark text-xs focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </div>

            {/* Grid Kartu Produk Kecil yang Bisa Diketuk */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[550px] overflow-y-auto p-1">
              {produkList
                ?.filter((p: any) =>
                  p.namaProduk.toLowerCase().includes(searchProduk.toLowerCase())
                )
                .map((p: any) => {
                  const isHabis = p.stok !== undefined && p.stok !== null && Number(p.stok) <= 0;
                  return (
                    <button
                      key={p.idProduk}
                      type="button"
                      disabled={isHabis}
                      onClick={() => handleTambahItem(p)}
                      className={`p-3 rounded-2xl border text-left flex flex-col justify-between transition-all hover:shadow-sm active:scale-95 ${
                        isHabis
                          ? 'opacity-40 bg-gray-50 border-gray-200 cursor-not-allowed'
                          : 'bg-tertiary/40 border-tertiary-dark hover:border-primary'
                      }`}
                    >
                      <div className="space-y-1">
                        <span className="font-bold text-neutral text-xs block line-clamp-1">
                          {p.namaProduk}
                        </span>
                        <span className="text-[11px] font-extrabold text-primary block">
                          {formatRupiah(p.harga)}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-semibold mt-2 ${
                          p.stok <= 5 ? 'text-rose-600' : 'text-neutral-muted'
                        }`}
                      >
                        {isHabis ? 'Habis' : `Stok: ${p.stok}`}
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>

        {/* Panel Kanan (5 Kolom): Keranjang Kasir & Pembayaran */}
        <div className="lg:col-span-5 p-6 rounded-3xl bg-white border border-tertiary-dark shadow-sm space-y-5">
          <div className="flex justify-between items-center pb-2 border-b border-tertiary-dark">
            <h3 className="font-black italic text-lg text-primary">Item Transaksi</h3>
            <span className="text-xs font-semibold text-neutral-muted">
              {kasirItems.length} Produk
            </span>
          </div>

          {/* List Item Kasir */}
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {kasirItems.length > 0 ? (
              kasirItems.map((item) => (
                <div
                  key={item.idVarian}
                  className="p-3 rounded-2xl bg-tertiary/40 border border-tertiary-dark flex items-center justify-between text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-bold text-neutral block truncate">
                      {item.namaProduk}
                    </span>
                    <span className="text-neutral-muted text-[11px]">
                      {formatRupiah(item.harga)} × {item.kuantitas}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center bg-white rounded-full border border-tertiary-dark p-0.5">
                      <button
                        onClick={() =>
                          setKasirItems(
                            kasirItems
                              .map((i) =>
                                (i.idVarian || i.idProduk) === (item.idVarian || item.idProduk)
                                  ? { ...i, kuantitas: i.kuantitas - 1 }
                                  : i
                              )
                              .filter((i) => i.kuantitas > 0)
                          )
                        }
                        className="w-5 h-5 flex items-center justify-center rounded-full hover:bg-tertiary"
                      >
                        <Minus className="w-3 h-3 text-neutral" />
                      </button>
                      <span className="w-6 text-center font-bold text-neutral">
                        {item.kuantitas}
                      </span>
                      <button
                        onClick={() => {
                          if (item.kuantitas < item.stokTersedia) {
                            setKasirItems(
                              kasirItems.map((i) =>
                                (i.idVarian || i.idProduk) === (item.idVarian || item.idProduk)
                                  ? { ...i, kuantitas: i.kuantitas + 1 }
                                  : i
                              )
                            );
                          }
                        }}
                        className="w-5 h-5 flex items-center justify-center rounded-full hover:bg-tertiary"
                      >
                        <Plus className="w-3 h-3 text-neutral" />
                      </button>
                    </div>

                    <button
                      onClick={() =>
                        setKasirItems(
                          kasirItems.filter(
                            (i) =>
                              (i.idVarian || i.idProduk) !== (item.idVarian || item.idProduk)
                          )
                        )
                      }
                      className="p-1 text-neutral-muted hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-neutral-muted text-center py-6 italic">
                Pilih produk dari panel kiri untuk menambahkan ke kasir.
              </p>
            )}
          </div>

          {/* Opsi Ambil / Kirim Kurir */}
          <div className="space-y-2 pt-2 border-t border-tertiary-dark">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMetodeSerah('Ambil di toko')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${
                  metodeSerah === 'Ambil di toko'
                    ? 'bg-primary text-white border-primary'
                    : 'bg-tertiary text-neutral border-tertiary-dark'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                <span>Ambil di Toko</span>
              </button>
              <button
                type="button"
                onClick={() => setMetodeSerah('Kirim')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${
                  metodeSerah === 'Kirim'
                    ? 'bg-primary text-white border-primary'
                    : 'bg-tertiary text-neutral border-tertiary-dark'
                }`}
              >
                <Truck className="w-3.5 h-3.5" />
                <span>Kirim Kurir</span>
              </button>
            </div>

            {metodeSerah === 'Kirim' && (
              <div className="p-3 rounded-2xl bg-tertiary/40 border border-tertiary-dark space-y-2 text-xs">
                <input
                  type="text"
                  placeholder="Nama Penerima"
                  value={namaPenerima}
                  onChange={(e) => setNamaPenerima(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-tertiary-dark text-xs"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={20}
                  placeholder="No. WhatsApp Penerima"
                  value={teleponPenerima}
                  onChange={(e) => setTeleponPenerima(hanyaAngka(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-tertiary-dark text-xs"
                />
                <input
                  type="text"
                  placeholder="Alamat Lengkap Tujuan"
                  value={alamatTujuan}
                  onChange={(e) => setAlamatTujuan(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-tertiary-dark text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={idKurir}
                    onChange={(e) => setIdKurir(Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded-lg bg-white border border-tertiary-dark text-xs"
                  >
                    {kurirList && kurirList.length > 0 ? (
                      kurirList.map((k: any) => {
                        const kurirId = Number(k.idKurir ?? k.Id_Kurir);
                        const kurirNama = k.namaKurir ?? k.Nama_Kurir;
                        return (
                          <option key={kurirId} value={kurirId}>
                            {kurirNama}
                          </option>
                        );
                      })
                    ) : (
                      <option value={1}>Kurir Internal</option>
                    )}
                  </select>
                  <input
                    type="number"
                    placeholder="Ongkir (Rp)"
                    value={ongkir || ''}
                    onChange={(e) => setOngkir(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-tertiary-dark text-xs font-bold"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Opsi Diskon */}
          <div className="space-y-2 pt-2 border-t border-tertiary-dark">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-neutral">Diskon:</span>
              <div className="flex gap-1">
                {(['Tanpa', 'Nominal', 'Persen'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setJenisDiskon(d);
                      if (d === 'Tanpa') setNilaiDiskon(0);
                    }}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      jenisDiskon === d
                        ? 'bg-primary text-white'
                        : 'bg-tertiary text-neutral'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {jenisDiskon !== 'Tanpa' && (
              <input
                type="number"
                placeholder={jenisDiskon === 'Nominal' ? 'Nominal Rp' : 'Persentase % (1-100)'}
                value={nilaiDiskon || ''}
                onChange={(e) => setNilaiDiskon(Number(e.target.value))}
                className="w-full px-3 py-1.5 rounded-xl border border-tertiary-dark text-xs font-bold"
              />
            )}
          </div>

          {/* Metode Pembayaran & Uang Diterima */}
          <div className="space-y-2 pt-2 border-t border-tertiary-dark">
            <div className="grid grid-cols-3 gap-1.5">
              {metodeList?.map((m: any) => {
                const mId = Number(m.Id_Metode || m.idMetode);
                return (
                  <button
                    key={mId}
                    type="button"
                    onClick={() => setIdMetode(mId)}
                    className={`py-1.5 px-2 rounded-xl text-xs font-bold border transition-all ${
                      Number(idMetode) === mId
                        ? 'bg-primary text-white border-primary'
                        : 'bg-tertiary text-neutral border-tertiary-dark'
                    }`}
                  >
                    {m.Nama_Metode}
                  </button>
                );
              })}
            </div>

            {!isTunai && (
              <div className="p-2.5 rounded-xl bg-tertiary/40 border border-tertiary-dark space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-neutral">
                    {buktiBayarUrl ? 'Bukti Bayar Tersedia' : 'Bukti Bayar Non-Tunai (Opsional)'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {buktiBayarUrl && (
                      <button
                        type="button"
                        onClick={() => setBuktiBayarModalOpen(true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold hover:bg-emerald-100 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Lihat</span>
                      </button>
                    )}
                    <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-tertiary-dark text-primary font-bold cursor-pointer hover:bg-tertiary transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {uploadingBukti
                          ? 'Mengunggah...'
                          : buktiBayarUrl
                          ? 'Ganti'
                          : 'Upload'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        className="hidden"
                        disabled={uploadingBukti}
                        onChange={handleUploadBuktiKasir}
                      />
                    </label>
                  </div>
                </div>
                {uploadBuktiError && (
                  <p className="text-[11px] text-rose-600 font-medium">{uploadBuktiError}</p>
                )}
              </div>
            )}

            {isTunai && (
              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] font-bold text-neutral block">
                    Uang Tunai Diterima (Rp) *
                  </label>
                  <button
                    type="button"
                    onClick={() => setNominalBayar(grandTotal)}
                    className="text-[10px] font-bold text-primary hover:underline"
                  >
                    Uang Pas ({formatRupiah(grandTotal)})
                  </button>
                </div>
                <input
                  type="number"
                  placeholder="Contoh: 50000"
                  value={nominalBayar}
                  onChange={(e) => setNominalBayar(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-tertiary-dark text-sm font-black text-neutral"
                />
                {/* Tombol Pecahan Cepat */}
                <div className="flex flex-wrap gap-1">
                  {[20000, 50000, 100000].map((nominal) => (
                    <button
                      key={nominal}
                      type="button"
                      onClick={() => setNominalBayar(nominal)}
                      className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-tertiary text-neutral hover:bg-tertiary-dark"
                    >
                      {formatRupiah(nominal)}
                    </button>
                  ))}
                </div>
                {bayarAngka > 0 && (
                  <div className="flex justify-between items-center pt-1 text-xs font-black">
                    <span className="text-neutral-muted">Kembalian:</span>
                    <span
                      className={
                        kembalian > 0 ? 'text-emerald-600 text-sm' : 'text-neutral'
                      }
                    >
                      {formatRupiah(kembalian)}
                    </span>
                  </div>
                )}
              </div>
            )}

            {perluBuktiPembayaran && (
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-neutral block">
                    Bukti Pembayaran ({selectedMetode?.Nama_Metode || 'QRIS / Transfer'}) *
                  </label>
                  {buktiPembayaran && (
                    <button
                      type="button"
                      onClick={handleHapusBuktiPembayaran}
                      className="text-[10px] font-bold text-rose-600 hover:underline flex items-center gap-0.5"
                    >
                      <X className="w-3 h-3" />
                      <span>Hapus</span>
                    </button>
                  )}
                </div>

                <input
                  ref={buktiInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleUploadBuktiPembayaran}
                  className="hidden"
                />

                {buktiPembayaran ? (
                  <div className="p-2.5 rounded-2xl bg-tertiary/40 border border-tertiary-dark space-y-2">
                    <div className="relative h-36 rounded-xl overflow-hidden bg-white border border-tertiary-dark flex items-center justify-center">
                      <img
                        src={buktiPembayaran}
                        alt="Pratinjau bukti pembayaran"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="flex-1 text-xs gap-1.5"
                        disabled={uploadingBukti}
                        onClick={() => buktiInputRef.current?.click()}
                      >
                        {uploadingBukti ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <UploadCloud className="w-3.5 h-3.5" />
                        )}
                        <span>{uploadingBukti ? 'Mengunggah...' : 'Ganti Bukti'}</span>
                      </Button>
                      <a
                        href={buktiPembayaran}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl border border-tertiary-dark bg-white text-xs font-bold text-primary hover:bg-tertiary inline-flex items-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Buka</span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={uploadingBukti}
                    onClick={() => buktiInputRef.current?.click()}
                    className="w-full p-3.5 rounded-2xl border-2 border-dashed border-primary/30 bg-tertiary/30 hover:bg-tertiary/60 transition-colors flex flex-col items-center justify-center gap-1 text-center disabled:opacity-60"
                  >
                    {uploadingBukti ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin text-primary" />
                        <span className="text-xs font-bold text-primary">
                          Mengunggah Bukti Pembayaran...
                        </span>
                      </>
                    ) : (
                      <>
                        <UploadCloud className="w-5 h-5 text-primary/70" />
                        <span className="text-xs font-bold text-primary">
                          Unggah Bukti Pembayaran
                        </span>
                        <span className="text-[10px] text-neutral-muted">
                          JPG, PNG, atau WEBP (Maks. 5 MB)
                        </span>
                      </>
                    )}
                  </button>
                )}

                {pesanUploadBukti && (
                  <p
                    className={`text-[11px] font-semibold ${
                      errorUploadBukti ? 'text-rose-600' : 'text-emerald-600'
                    }`}
                  >
                    {pesanUploadBukti}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Total Besar & Simpan Transaksi */}
          <div className="pt-2 border-t border-tertiary-dark space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-neutral uppercase">Total Tagihan:</span>
              <span className="text-2xl font-black italic text-primary">
                {formatRupiah(grandTotal)}
              </span>
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full gap-2 shadow-md"
              disabled={loadingSimpan || uploadingBukti || kasirItems.length === 0}
              onClick={handleSimpanTransaksi}
            >
              <span>{loadingSimpan ? 'Menyimpan Transaksi...' : 'Simpan Transaksi (Lunas)'}</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Modal Cetak Struk Setelah Transaksi Sukses sesuai PRD SCR-09 */}
      <Modal
        isOpen={strukModalOpen}
        onClose={handleTransaksiBaru}
        title="Transaksi Berhasil Disimpan"
      >
        <div className="space-y-4">
          {/* Header Ikon Berhasil */}
          <div className="text-center space-y-1">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center shadow-sm">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="font-black italic text-primary text-xl">Pembayaran Diterima</h4>
            <p className="text-xs text-neutral-muted">
              Kode Transaksi:{' '}
              <strong className="text-primary font-bold">
                {hasilTransaksi?.kodePenjualan || hasilTransaksi?.nomorPenjualan}
              </strong>
            </p>
          </div>

          {/* Struk Teks Kasir Sesuai Gambar */}
          <StrukTransaksi
            nomorTransaksi={hasilTransaksi?.kodePenjualan || hasilTransaksi?.nomorPenjualan || '-'}
            waktuTransaksi={hasilTransaksi?.waktu || new Date()}
            metodePembayaran={hasilTransaksi?.namaMetode || 'Tunai'}
            items={hasilTransaksi?.items || []}
            jumlahPembelian={hasilTransaksi?.jumlahBeli}
            diskon={hasilTransaksi?.diskonRp || 0}
            bayar={hasilTransaksi?.bayar}
            totalPembayaran={hasilTransaksi?.total || grandTotal}
            kembalian={hasilTransaksi?.kembali}
          />

          {hasilTransaksi?.buktiPembayaran && (
            <div className="print:hidden p-3 rounded-2xl bg-tertiary/40 border border-tertiary-dark space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-primary">
                <span>Bukti Pembayaran ({hasilTransaksi?.namaMetode})</span>
                <a
                  href={hasilTransaksi.buktiPembayaran}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka Gambar</span>
                </a>
              </div>
              <div className="h-36 rounded-xl overflow-hidden bg-white border border-tertiary-dark flex items-center justify-center">
                <img
                  src={hasilTransaksi.buktiPembayaran}
                  alt="Bukti pembayaran transaksi"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          )}

          {/* Tombol Aksi Cetak & Transaksi Baru */}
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
              onClick={handleTransaksiBaru}
            >
              Transaksi Baru
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Pratinjau Bukti Bayar Non-Tunai */}
      <Modal
        isOpen={buktiBayarModalOpen && !isTunai && !!buktiBayarUrl}
        onClose={() => setBuktiBayarModalOpen(false)}
        title={`Bukti Pembayaran ${pesananData?.kodePesanan ? `#${pesananData.kodePesanan}` : 'Kasir'}`}
      >
        {buktiBayarUrl && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-tertiary-dark bg-tertiary/30 p-3 flex items-center justify-center max-h-[65vh] overflow-auto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={buktiBayarUrl}
                alt="Bukti Pembayaran"
                className="max-h-[60vh] w-auto rounded-xl object-contain"
              />
            </div>
            <div className="flex gap-2">
              <a
                href={buktiBayarUrl}
                target="_blank"
                rel="noreferrer"
                className="flex-1"
              >
                <Button variant="outline" size="md" className="w-full gap-1.5">
                  <ExternalLink className="w-4 h-4" />
                  <span>Buka Gambar Penuh</span>
                </Button>
              </a>
              <Button
                variant="primary"
                size="md"
                className="flex-1"
                onClick={() => setBuktiBayarModalOpen(false)}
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

export default function KasirPOSPage() {
  return (
    <React.Suspense fallback={<div className="max-w-7xl mx-auto p-8 text-neutral-muted">Memuat Kasir POS...</div>}>
      <KasirPOSContent />
    </React.Suspense>
  );
}