'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import useSWR from 'swr';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { ArrowLeft, Save, DollarSign, UploadCloud, CheckCircle2, Loader2 } from 'lucide-react';
import { fetcher, apiRequest } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { StickyErrorBanner } from '@/components/ui/StickyErrorBanner';
import { formatRupiah } from '@/lib/utils';

const ubahProdukSchema = z.object({
  namaProduk: z.string().min(3, 'Nama produk minimal 3 karakter').max(100),
  idKategori: z.coerce.number().min(1, 'Pilih kategori produk'),
  stokFisik: z.coerce.number().min(0, 'Stok minimal 0').optional(),
  deskripsi: z.string().max(500, 'Maksimal 500 karakter').optional(),
  foto: z.string().optional(),
});

type UbahProdukFormValues = z.infer<typeof ubahProdukSchema>;

export default function UbahProdukPage() {
  const router = useRouter();
  const params = useParams();
  const idProduk = params?.id;

  const [loading, setLoading] = useState(false);
  const [errorPesan, setErrorPesan] = useState('');
  const [uploadingFoto, setUploadingFoto] = useState(false);
  const [pesanUpload, setPesanUpload] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: produk, isLoading: loadingProduk } = useSWR<any>(
    idProduk ? `/api/admin/produk/${idProduk}` : null,
    fetcher
  );

  const { data: rawKategori } = useSWR<any[]>('/api/admin/kategori', fetcher);
  const urutanKatalog = ['Roti', 'Bolu', 'Kue Kering', 'Bolen', 'Lainnya'];
  const daftarKategori = React.useMemo(() => {
    if (!rawKategori || !Array.isArray(rawKategori)) return [];
    const seen = new Set<string>();
    const unique = rawKategori.filter((k) => {
      const key = (k.Nama_Kategori || '').trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return unique.sort((a, b) => {
      const idxA = urutanKatalog.indexOf(a.Nama_Kategori);
      const idxB = urutanKatalog.indexOf(b.Nama_Kategori);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return (a.Nama_Kategori || '').localeCompare(b.Nama_Kategori || '');
    });
  }, [rawKategori]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<UbahProdukFormValues>({
    resolver: zodResolver(ubahProdukSchema),
    defaultValues: {
      namaProduk: '',
      idKategori: 1,
      stokFisik: 0,
      deskripsi: '',
      foto: '',
    },
  });

  useEffect(() => {
    if (produk) {
      setValue('namaProduk', produk.namaProduk || '');
      setValue('idKategori', produk.idKategori || 1);
      setValue('stokFisik', produk.stok ?? 0);
      setValue('deskripsi', produk.deskripsi || '');
      setValue('foto', produk.foto || '');
    }
  }, [produk, setValue]);

  const formValues = watch();
  const charCount = (formValues.deskripsi || '').length;
  const errorSnapshotRef = useRef<string | null>(null);
  const formSnapshot = JSON.stringify(formValues);

  useEffect(() => {
    if (!errorPesan) {
      errorSnapshotRef.current = null;
      return;
    }
    if (errorSnapshotRef.current === null) {
      errorSnapshotRef.current = formSnapshot;
      return;
    }
    if (errorSnapshotRef.current !== formSnapshot) {
      setErrorPesan('');
    }
  }, [errorPesan, formSnapshot]);

  const handleUploadFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setPesanUpload('Harap pilih file gambar (JPG, PNG, atau WEBP)');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setPesanUpload('Ukuran file maksimal 5 MB');
      return;
    }

    setUploadingFoto(true);
    setPesanUpload('');

    try {
      const formData = new FormData();
      formData.append('file', file);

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
        setValue('foto', json.data.url, { shouldValidate: true });
        setPesanUpload('Foto berhasil diperbarui!');
      } else {
        setPesanUpload(json.pesan || 'Gagal mengunggah foto');
      }
    } catch (err: any) {
      setPesanUpload(err.message || 'Gagal terhubung ke server upload');
    } finally {
      setUploadingFoto(false);
    }
  };

  const onSubmit = async (data: UbahProdukFormValues) => {
    setLoading(true);
    setErrorPesan('');

    try {
      const res = await apiRequest(`/api/admin/produk/${idProduk}`, {
        method: 'PATCH',
        body: JSON.stringify({
          namaProduk: data.namaProduk,
          idKategori: Number(data.idKategori),
          deskripsi: data.deskripsi || '',
          foto: data.foto || undefined,
        }),
      });

      if (res.status === 'success') {
        if (data.stokFisik !== undefined && Number(data.stokFisik) !== Number(produk?.stok)) {
          const targetVarian = produk?.idVarian || idProduk;
          try {
            await apiRequest(`/api/admin/stok/${targetVarian}`, {
              method: 'PATCH',
              body: JSON.stringify({
                stokBaru: Number(data.stokFisik),
                keterangan: 'Pembaruan stok via Ubah Produk',
              }),
            });
          } catch (stokErr) {
            console.error('Gagal memperbarui stok:', stokErr);
          }
        }
        router.push('/admin/produk');
      } else {
        setErrorPesan(res.pesan || 'Gagal memperbarui data produk');
      }
    } catch (err: any) {
      setErrorPesan(err.message || 'Terjadi kesalahan saat memperbarui produk.');
    } finally {
      setLoading(false);
    }
  };

  if (loadingProduk) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-neutral-muted">
        Memuat data produk...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex items-center gap-3">
        <Link href="/admin/produk">
          <Button variant="ghost" size="icon" aria-label="Kembali">
            <ArrowLeft className="w-5 h-5 text-neutral" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-black italic text-primary">Ubah Data Produk</h1>
          <p className="text-xs text-neutral-muted">
            Perbarui informasi nama, kategori, foto, dan deskripsi produk.
          </p>
        </div>
      </div>

      <StickyErrorBanner message={errorPesan} onClose={() => setErrorPesan('')} />

      {/* Catatan Sesuai PRD SCR-05: Harga diubah di halaman Ubah Harga tersendiri */}
      <div className="p-4 rounded-2xl bg-tertiary border border-tertiary-dark flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-neutral-muted uppercase tracking-wider block">
            Harga Saat Ini (Read-Only)
          </span>
          <span className="text-lg font-black text-neutral">
            {formatRupiah(produk?.harga || 0)}
          </span>
        </div>
        <Link href={`/admin/produk/${idProduk}/harga`}>
          <Button variant="outline" size="sm" className="gap-1.5 bg-white">
            <DollarSign className="w-4 h-4 text-primary" />
            <span>Ubah Harga & Riwayat</span>
          </Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          {/* Kolom Kiri: Upload Foto Langsung */}
          <div className="p-6 rounded-3xl bg-white border border-tertiary-dark space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-neutral">Foto Produk</h3>
              {formValues.foto && (
                <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Terpasang
                </span>
              )}
            </div>

            <div className="relative aspect-square w-full rounded-2xl bg-tertiary/60 border border-tertiary-dark overflow-hidden flex items-center justify-center group">
              {formValues.foto ? (
                <>
                  <Image
                    src={formValues.foto}
                    alt="Foto Produk"
                    fill
                    unoptimized
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-neutral/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-full bg-white text-xs font-bold text-primary shadow-md hover:bg-tertiary"
                    >
                      Ganti Foto
                    </button>
                  </div>
                </>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="text-center p-4 cursor-pointer hover:scale-105 transition-transform"
                >
                  <UploadCloud className="w-10 h-10 mx-auto text-primary/60 mb-2" />
                  <span className="text-xs font-bold text-primary block">Klik untuk Unggah Foto</span>
                  <span className="text-[10px] text-neutral-muted block mt-0.5">JPG, PNG, atau WEBP</span>
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadFoto}
              className="hidden"
            />

            <div className="space-y-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full gap-2 text-xs"
                disabled={uploadingFoto}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploadingFoto ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                    <span>Mengunggah Foto...</span>
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-4 h-4" />
                    <span>{formValues.foto ? 'Ganti File Foto' : 'Pilih File Foto dari Perangkat'}</span>
                  </>
                )}
              </Button>

              {pesanUpload && (
                <p
                  className={`text-xs text-center font-medium ${
                    pesanUpload.includes('berhasil') ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {pesanUpload}
                </p>
              )}
            </div>
          </div>

          {/* Kolom Kanan: Detail Informasi */}
          <div className="md:col-span-2 p-6 rounded-3xl bg-white border border-tertiary-dark space-y-4">
            <div>
              <label className="text-xs font-bold text-neutral block mb-1">
                Nama Produk *
              </label>
              <input
                type="text"
                {...register('namaProduk')}
                className="w-full px-4 py-2.5 rounded-xl border border-tertiary-dark text-sm focus:ring-1 focus:ring-primary focus:outline-none"
              />
              {errors.namaProduk && (
                <span className="text-xs text-rose-600 mt-1 block">
                  {errors.namaProduk.message}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-neutral block mb-1">
                  Kategori Produk *
                </label>
                <select
                  {...register('idKategori')}
                  className="w-full px-4 py-2.5 rounded-xl border border-tertiary-dark text-sm focus:ring-1 focus:ring-primary focus:outline-none bg-white"
                >
                  {daftarKategori?.map((k: any) => (
                    <option key={k.Id_Kategori} value={k.Id_Kategori}>
                      {k.Nama_Kategori}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-neutral block mb-1">
                  Stok Fisik Tersedia (Buah)
                </label>
                <input
                  type="number"
                  min="0"
                  {...register('stokFisik')}
                  className="w-full px-4 py-2.5 rounded-xl border border-tertiary-dark text-sm font-bold focus:ring-1 focus:ring-primary focus:outline-none"
                />
                {errors.stokFisik && (
                  <span className="text-xs text-rose-600 mt-1 block">
                    {errors.stokFisik.message}
                  </span>
                )}
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-neutral">Deskripsi Produk</label>
                <span className="text-[10px] text-neutral-muted">{charCount}/500</span>
              </div>
              <textarea
                rows={4}
                {...register('deskripsi')}
                className="w-full px-4 py-2.5 rounded-xl border border-tertiary-dark text-sm focus:ring-1 focus:ring-primary focus:outline-none"
              />
              {errors.deskripsi && (
                <span className="text-xs text-rose-600 mt-1 block">
                  {errors.deskripsi.message}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link href="/admin/produk">
            <Button variant="ghost" size="md">
              Batal
            </Button>
          </Link>
          <Button type="submit" variant="primary" size="md" className="gap-2" disabled={loading}>
            <Save className="w-4 h-4" />
            <span>{loading ? 'Menyimpan...' : 'Perbarui Produk'}</span>
          </Button>
        </div>
      </form>
    </div>
  );
}