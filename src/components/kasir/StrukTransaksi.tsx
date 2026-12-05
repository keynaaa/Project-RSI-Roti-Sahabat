'use client';

import React from 'react';
import { Calendar, Clock, Phone } from 'lucide-react';
import { Instagram } from '@/components/ui/InstagramIcon';
import { formatRupiah } from '@/lib/utils';

export interface StrukItem {
  namaProduk: string;
  kuantitas: number;
  harga: number;
  subtotal?: number;
}

export interface StrukTransaksiProps {
  nomorTransaksi: string;
  waktuTransaksi?: string | Date;
  metodePembayaran?: string;
  items: StrukItem[];
  jumlahPembelian?: number;
  diskon?: number;
  bayar?: number;
  totalPembayaran: number;
  kembalian?: number;
  telepon?: string;
  instagram?: string;
}

export function StrukTransaksi({
  nomorTransaksi,
  waktuTransaksi,
  metodePembayaran = 'Tunai',
  items = [],
  jumlahPembelian,
  diskon = 0,
  bayar,
  totalPembayaran,
  kembalian,
  telepon = '0857 9940 2313',
  instagram = '@rotisahabat_kebumen',
}: StrukTransaksiProps) {
  // Hitung jumlah total kuantitas jika tidak diberikan
  const totalQty =
    jumlahPembelian !== undefined
      ? jumlahPembelian
      : items.reduce((acc, curr) => acc + Number(curr.kuantitas || 1), 0);

  // Format tanggal & jam sesuai format pada foto struk
  const dateObj = waktuTransaksi ? new Date(waktuTransaksi) : new Date();

  const strTanggal = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(dateObj);

  const strJamRaw = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(dateObj);
  const strJam = `${strJamRaw.replace('.', ':')} WIB`;

  const nominalBayar = bayar !== undefined ? bayar : totalPembayaran;
  const nominalKembalian =
    kembalian !== undefined ? kembalian : Math.max(0, nominalBayar - totalPembayaran);

  return (
    <div
      id="struk-cetak-area"
      className="p-5 rounded-2xl bg-[#FDFBFE] border-2 border-[#DFCCE6] text-[#3F193D] font-sans text-xs space-y-3 shadow-xs"
    >
      {/* 1. Header Toko */}
      <div className="text-center space-y-0.5">
        <h2 className="font-extrabold text-sm sm:text-base tracking-wider uppercase text-[#3F193D]">
          TOKO ROTI SAHABAT KEBUMEN
        </h2>
        <p className="text-[11px] sm:text-xs text-[#5C325A]">
          Jl. Kutoarjo NO. 8 Jatisari Kebumen
        </p>
      </div>

      {/* Garis Pemisah Putus-putus */}
      <div className="border-b border-dashed border-[#B88EC0] my-2" />

      {/* 2. Tanggal & Jam */}
      <div className="flex items-center justify-center gap-3 sm:gap-4 text-[11px] sm:text-xs font-semibold text-[#4A1F48]">
        <div className="flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
          <span>{strTanggal}</span>
        </div>
        <span className="text-[#B88EC0]">|</span>
        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
          <span>{strJam}</span>
        </div>
      </div>

      {/* Garis Pemisah Putus-putus */}
      <div className="border-b border-dashed border-[#B88EC0] my-2" />

      {/* 3. Info Transaksi */}
      <div className="space-y-0.5 text-xs font-semibold text-[#4A1F48]">
        <div>
          <span>No: </span>
          <span className="font-bold">{nomorTransaksi}</span>
        </div>
        <div>
          <span>Metode Pembayaran : </span>
          <span className="font-bold">{metodePembayaran}</span>
        </div>
      </div>

      {/* Garis Pemisah Putus-putus */}
      <div className="border-b border-dashed border-[#B88EC0] my-2" />

      {/* 4. Tabel Daftar Produk */}
      <div className="space-y-1.5">
        {/* Header Tabel */}
        <div className="grid grid-cols-12 text-[11px] sm:text-xs font-bold text-[#3F193D] pb-1">
          <div className="col-span-1">No</div>
          <div className="col-span-4">Nama Produk</div>
          <div className="col-span-2 text-center">Jumlah</div>
          <div className="col-span-2 text-right">Harga Satuan</div>
          <div className="col-span-3 text-right">Total Harga</div>
        </div>

        {/* Garis Pemisah Tipis Putus-putus */}
        <div className="border-b border-dashed border-[#B88EC0]" />

        {/* Baris Item Produk */}
        <div className="space-y-1 pt-1">
          {items.map((item, idx) => {
            const sub = item.subtotal !== undefined ? item.subtotal : item.harga * item.kuantitas;
            return (
              <div
                key={idx}
                className="grid grid-cols-12 text-[11px] sm:text-xs font-medium text-[#4A1F48] items-center"
              >
                <div className="col-span-1">{idx + 1}.</div>
                <div className="col-span-4 font-semibold text-neutral-800 line-clamp-1">
                  {item.namaProduk}
                </div>
                <div className="col-span-2 text-center">{item.kuantitas}</div>
                <div className="col-span-2 text-right">{formatRupiah(item.harga)}</div>
                <div className="col-span-3 text-right font-semibold">
                  {formatRupiah(sub)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Garis Pemisah Putus-putus */}
      <div className="border-b border-dashed border-[#B88EC0] my-2" />

      {/* 5. Ringkasan Pembayaran & Total */}
      <div className="flex justify-end text-xs font-medium text-[#4A1F48]">
        <div className="w-full sm:w-72 space-y-1">
          <div className="flex justify-between">
            <span className="text-[#5C325A]">Jumlah Pembelian :</span>
            <span className="font-bold text-[#3F193D]">{totalQty}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#5C325A]">Diskon :</span>
            <span className="font-bold text-[#3F193D]">
              {diskon > 0 ? `- ${formatRupiah(diskon)}` : 'Rp 0'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#5C325A]">Bayar :</span>
            <span className="font-bold text-[#3F193D]">{formatRupiah(nominalBayar)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#5C325A]">Total Pembayaran :</span>
            <span className="font-bold text-primary">{formatRupiah(totalPembayaran)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#5C325A]">Kembalian :</span>
            <span className="font-bold text-[#3F193D]">{formatRupiah(nominalKembalian)}</span>
          </div>
        </div>
      </div>

      {/* Garis Pemisah Putus-putus */}
      <div className="border-b border-dashed border-[#B88EC0] my-2" />

      {/* 6. Footer Struk (Kontak & Terima Kasih) */}
      <div className="space-y-1 text-[11px] sm:text-xs text-[#4A1F48]">
        <div className="flex items-center gap-2">
          <Phone className="w-3.5 h-3.5 text-primary shrink-0" />
          <span>
            No. Telepon : <strong className="font-semibold">{telepon}</strong>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Instagram className="w-3.5 h-3.5 text-primary shrink-0" />
          <span>
            Instagram : <strong className="font-semibold">{instagram}</strong>
          </span>
        </div>
        <div className="text-center font-bold text-xs sm:text-sm tracking-wider uppercase text-[#3F193D] pt-2">
          TERIMA KASIH
        </div>
      </div>
    </div>
  );
}