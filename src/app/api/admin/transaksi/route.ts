import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { TransaksiService } from '@/server/services/TransaksiService';
import { cekPeran } from '@/server/http/authMiddleware';
import { tanganiGalat } from '@/server/http/tanganiGalat';
import { isPembayaranTunai } from '@/lib/utils';

const simpanTransaksiSchema = z.object({
  idPesanan: z.number().int().positive().nullable().optional(),
  items: z.array(
    z.object({
      idVarian: z.number().int().positive(),
      qty: z.number().int().positive('Jumlah item harus lebih dari 0'),
    })
  ).min(1, 'Daftar item tidak boleh kosong'),
  idMetodePembayaran: z.number().int().positive(),
  uangDiterima: z.number().min(0).optional(),
  buktiPembayaran: z.string().trim().max(255).nullable().optional(),
  tipeDiskon: z.enum(['nominal', 'persen', 'tanpa']).optional(),
  nilaiDiskon: z.number().min(0).optional(),
  kirim: z.boolean().optional(),
  ongkir: z.number().min(0).optional(),
  idKurir: z.number().int().positive().optional(),
  namaPenerima: z.string().optional(),
  teleponPenerima: z
    .string()
    .trim()
    .regex(/^\d{8,20}$/, 'Nomor telepon penerima wajib berupa angka (8–20 digit)')
    .optional()
    .or(z.literal('')),
  alamatPenerima: z.string().optional(),
  kotaPenerima: z.string().optional(),
});

const transaksiService = new TransaksiService();

export async function POST(req: NextRequest) {
  try {
    const sesi = cekPeran(req, ['Owner', 'Staff']);
    const rawBody = await req.json();

    // Normalisasi format payload
    const body: any = { ...rawBody };

    if (Array.isArray(body.items)) {
      body.items = body.items.map((i: any) => ({
        idVarian: Number(i.idVarian || i.idProduk),
        qty: Number(i.qty || i.kuantitas || 1),
      }));
    }

    if (!body.idMetodePembayaran && body.metodePembayaran?.idMetode) {
      body.idMetodePembayaran = Number(body.metodePembayaran.idMetode);
    }
    if (body.uangDiterima === undefined && body.metodePembayaran?.nominalBayar !== undefined) {
      body.uangDiterima = Number(body.metodePembayaran.nominalBayar);
    }
    if (!body.buktiPembayaran && body.metodePembayaran?.buktiPembayaran) {
      body.buktiPembayaran = String(body.metodePembayaran.buktiPembayaran);
    }

    if (!body.tipeDiskon && body.diskon?.tipe) {
      const t = String(body.diskon.tipe).toLowerCase();
      body.tipeDiskon = t === 'nominal' ? 'nominal' : t === 'persen' ? 'persen' : 'tanpa';
      body.nilaiDiskon = Number(body.diskon.nominal || body.diskon.persen || 0);
    }

    if (body.kirim === undefined && body.serahTerima?.jenis) {
      body.kirim = body.serahTerima.jenis === 'Kirim';
      if (body.kirim) {
        body.ongkir = Number(body.serahTerima.ongkir || 0);
        body.idKurir = Number(body.serahTerima.idKurir || 1);
        body.namaPenerima = body.serahTerima.namaPenerima;
        body.teleponPenerima = body.serahTerima.teleponPenerima;
        body.alamatPenerima = body.serahTerima.alamatTujuan;
        body.kotaPenerima = body.serahTerima.kotaTujuan;
      }
    }

    const parsed = simpanTransaksiSchema.parse(body);

    const hasil = await transaksiService.simpanTransaksi(parsed, sesi);

    return NextResponse.json(
      {
        status: 'success',
        pesan: 'Transaksi berhasil disimpan',
        data: {
          idPenjualan: hasil.penjualan.Id_Penjualan,
          kodePenjualan: hasil.penjualan.Kode_Penjualan,
          totalPenjualan: Number(hasil.penjualan.Total_Penjualan),
          jumlahDibayar: Number(hasil.penjualan.Jumlah_Dibayar),
          kembalian: hasil.kembalian,
          buktiPembayaran: hasil.buktiPembayaran ?? null,
          resi: hasil.pengiriman?.Nomor_Resi ?? null,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return tanganiGalat(error);
  }
}

export async function GET(req: NextRequest) {
  try {
    cekPeran(req, ['Owner', 'Staff']);
    const { searchParams } = new URL(req.url);
    const awalStr = searchParams.get('awal');
    const akhirStr = searchParams.get('akhir');
    const status = searchParams.get('status') || undefined;

    const filter: any = { status };
    if (awalStr) filter.tanggalAwal = new Date(awalStr);
    if (akhirStr) filter.tanggalAkhir = new Date(akhirStr);

    const list = await transaksiService.daftar(filter);

    const mapped = list.map((p) => ({
      idPenjualan: p.Id_Penjualan,
      kodePenjualan: p.Kode_Penjualan,
      nomorPenjualan: p.Kode_Penjualan,
      tanggal: p.Tanggal_Penjualan,
      tanggalPenjualan: p.Tanggal_Penjualan,
      kasir: p.Pengguna?.Nama_Pengguna ?? 'Kasir',
      namaKasir: p.Pengguna?.Nama_Pengguna ?? 'Kasir',
      subtotal: Number(p.Subtotal),
      diskon: Number(p.Diskon),
      biayaLain: Number(p.Biaya_Lain),
      total: Number(p.Total_Penjualan),
      totalAkhir: Number(p.Total_Penjualan),
      totalPenjualan: Number(p.Total_Penjualan),
      status: p.Status_Penjualan,
      statusPenjualan: p.Status_Penjualan,
      metode: p.Pembayaran?.[0]?.MetodePembayaran?.Nama_Metode ?? 'Tunai',
      metodePembayaran: p.Pembayaran?.[0]?.MetodePembayaran?.Nama_Metode ?? 'Tunai',
      buktiPembayaran: isPembayaranTunai(p.Pembayaran?.[0]?.MetodePembayaran?.Nama_Metode ?? 'Tunai')
        ? null
        : (p.Pembayaran?.[0]?.Bukti_Pembayaran ?? p.Pesanan?.Bukti_Pembayaran ?? null),
      keterangan: p.Keterangan,
      itemCount: p.DetailPenjualan.length,
      items: p.DetailPenjualan.map((d) => ({
        idVarian: d.Id_Varian,
        namaProduk: d.VarianProduk?.Produk?.Nama_Produk || 'Item Roti',
        kuantitas: d.Jumlah_Item,
        jumlah: d.Jumlah_Item,
        harga: Number(d.Harga_Satuan),
        hargaSatuan: Number(d.Harga_Satuan),
        diskonItem: Number(d.Diskon_Item || 0),
        subtotal: Number(d.Jumlah_Item) * Number(d.Harga_Satuan) - Number(d.Diskon_Item || 0),
      })),
    }));

    return NextResponse.json({
      status: 'success',
      data: mapped,
    });
  } catch (error) {
    return tanganiGalat(error);
  }
}