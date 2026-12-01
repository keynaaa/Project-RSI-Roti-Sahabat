'use client';

import React from 'react';
import { Package, Truck, Phone, AlertTriangle, Calendar, MapPin } from 'lucide-react';
import { Instagram } from '@/components/ui/InstagramIcon';
import { formatTanggal } from '@/lib/utils';

export interface LabelItem {
  namaProduk: string;
  kuantitas: number;
}

export interface LabelPengirimanProps {
  nomorResi: string;
  kodePesanan?: string | null;
  namaKurir?: string;
  namaPenerima: string;
  teleponPenerima?: string;
  alamatTujuan?: string;
  kotaTujuan?: string;
  tanggalKirim?: string | Date;
  items?: LabelItem[];
  teleponPengirim?: string;
  instagramPengirim?: string;
  alamatPengirim?: string;
}

export function LabelPengiriman({
  nomorResi,
  kodePesanan,
  namaKurir = 'Kurir Toko',
  namaPenerima,
  teleponPenerima = '-',
  alamatTujuan = '-',
  kotaTujuan = 'Kebumen',
  tanggalKirim,
  items = [],
  teleponPengirim = '0857 9940 2313',
  instagramPengirim = '@rotisahabat_kebumen',
  alamatPengirim = 'Jl. Kutoarjo NO. 8 Jatisari Kebumen',
}: LabelPengirimanProps) {
  const tanggalFormat = formatTanggal(tanggalKirim || new Date());
  const totalPcs = items.reduce((acc, curr) => acc + Number(curr.kuantitas || 1), 0);

  return (
    <div
      id="label-cetak-area"
      className="p-5 rounded-2xl bg-white border-2 border-[#B88EC0] text-[#3F193D] font-sans text-xs space-y-3.5 shadow-sm print:border-black print:text-black"
    >
      {/* 1. Header Toko & Kurir */}
      <div className="flex items-center justify-between border-b-2 border-dashed border-[#DFCCE6] pb-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5">
            <Package className="w-4 h-4 text-primary shrink-0" />
            <h2 className="font-extrabold text-sm sm:text-base uppercase tracking-wider text-primary">
              TOKO ROTI SAHABAT KEBUMEN
            </h2>
          </div>
          <p className="text-[11px] text-neutral-muted">
            Spesialis Roti & Kue Segar Berkualitas
          </p>
        </div>

        <div className="text-right">
          <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary/10 text-primary font-bold text-xs border border-primary/20">
            <Truck className="w-3.5 h-3.5" />
            <span>{namaKurir}</span>
          </div>
          <p className="text-[10px] text-neutral-muted mt-0.5">LAYANAN REGULER</p>
        </div>
      </div>

      {/* 2. Nomor Resi & Tanggal (Barcode Box) */}
      <div className="bg-[#FAF6FC] border border-[#DFCCE6] rounded-xl p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <div>
          <span className="text-[10px] uppercase font-bold text-neutral-muted tracking-wider block">
            Nomor Resi Pengiriman
          </span>
          <span className="font-mono font-black text-lg sm:text-xl text-primary tracking-wider block">
            {nomorResi || 'RS-SAHABAT'}
          </span>
          {kodePesanan && (
            <span className="text-[11px] text-neutral-muted font-medium">
              No. Pesanan: <strong className="text-neutral-800">{kodePesanan}</strong>
            </span>
          )}
        </div>

        <div className="text-left sm:text-right">
          <span className="text-[10px] uppercase font-bold text-neutral-muted tracking-wider block">
            Tanggal Kirim
          </span>
          <div className="flex items-center gap-1 font-semibold text-neutral-800 text-xs">
            <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>{tanggalFormat}</span>
          </div>
        </div>
      </div>

      {/* 3. Kotak Penerima & Pengirim (2 Kolom) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Kolom Penerima */}
        <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 space-y-1">
          <div className="flex items-center gap-1 text-primary font-bold text-xs uppercase tracking-wider">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>PENERIMA (TUJUAN)</span>
          </div>
          <div className="pt-1">
            <p className="font-bold text-sm text-neutral-900">{namaPenerima}</p>
            <p className="text-xs font-semibold text-neutral-700 mt-0.5">
              Telp: {teleponPenerima}
            </p>
            <p className="text-xs text-neutral-700 mt-1 leading-relaxed">
              {alamatTujuan}
            </p>
            <p className="text-xs font-bold text-primary mt-1">
              Kota / Kab: {kotaTujuan}
            </p>
          </div>
        </div>

        {/* Kolom Pengirim */}
        <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 space-y-1">
          <div className="flex items-center gap-1 text-neutral-700 font-bold text-xs uppercase tracking-wider">
            <Package className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>PENGIRIM (ASAL)</span>
          </div>
          <div className="pt-1">
            <p className="font-bold text-sm text-neutral-900">Toko Roti Sahabat</p>
            <p className="text-xs font-semibold text-neutral-700 mt-0.5">
              Telp: {teleponPengirim}
            </p>
            <p className="text-xs text-neutral-700 mt-1 leading-relaxed">
              {alamatPengirim}
            </p>
            <p className="text-xs font-medium text-neutral-600 mt-1">
              Instagram: {instagramPengirim}
            </p>
          </div>
        </div>
      </div>

      {/* 4. Daftar Isi Roti */}
      <div className="border border-[#DFCCE6] rounded-xl p-3 space-y-2 bg-[#FDFBFE]">
        <div className="flex justify-between items-center border-b border-dashed border-[#DFCCE6] pb-1.5">
          <span className="font-bold text-xs text-primary uppercase tracking-wider">
            Isi Paket Roti & Kue
          </span>
          <span className="text-[11px] font-bold text-neutral-700">
            Total: {totalPcs > 0 ? `${totalPcs} pcs` : '1 Paket'}
          </span>
        </div>

        {items && items.length > 0 ? (
          <div className="space-y-1 max-h-40 overflow-y-auto">
            {items.map((it, idx) => (
              <div
                key={idx}
                className="flex justify-between items-center text-xs text-neutral-800"
              >
                <span>
                  {idx + 1}. {it.namaProduk}
                </span>
                <span className="font-bold">x{it.kuantitas}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-neutral-600 italic">
            Aneka Roti Segar Roti Sahabat Kebumen
          </p>
        )}
      </div>

      {/* 5. Warning Card (Fragile) */}
      <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 flex items-center gap-2.5">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
        <div className="text-[11px] leading-tight">
          <strong className="font-bold uppercase tracking-wide text-amber-800 block">
            ΓÜá∩╕Å MAKANAN FRESH ΓÇó MUDAH HANCUR
          </strong>
          <span>JANGAN DIBANTING / JANGAN DIBALIK ΓÇó HINDARI PANAS TERIK</span>
        </div>
      </div>

      {/* 6. Footer Struk */}
      <div className="flex items-center justify-between text-[10px] text-neutral-muted border-t border-dashed border-[#DFCCE6] pt-2">
        <div className="flex items-center gap-1">
          <Phone className="w-3 h-3 text-primary shrink-0" />
          <span>CS: {teleponPengirim}</span>
        </div>
        <div className="flex items-center gap-1">
          <Instagram className="w-3 h-3 text-primary shrink-0" />
          <span>{instagramPengirim}</span>
        </div>
        <span>Terima Kasih Telah Berbelanja</span>
      </div>
    </div>
  );
}