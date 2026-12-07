import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { PesananService } from '@/server/services/PesananService';
import { cekPeran } from '@/server/http/authMiddleware';
import { tanganiGalat } from '@/server/http/tanganiGalat';

const buatPesananSchema = z.object({
  items: z.array(
    z.object({
      idVarian: z.number().int().positive(),
      qty: z.number().int().positive(),
    })
  ).min(1, 'Daftar item tidak boleh kosong'),
  metode: z.enum(['AmbilDiToko', 'Kirim']),
  metodePembayaran: z.string().max(100).optional(),
  namaPenerima: z.string().optional(),
  telepon: z
    .string()
    .trim()
    .regex(/^\d{8,20}$/, 'Nomor telepon wajib berupa angka (8–20 digit)')
    .optional()
    .or(z.literal('')),
  alamat: z.string().optional(),
  kota: z.string().optional(),
  catatan: z.string().max(500).optional(),
});

const pesananService = new PesananService();

export async function GET(req: NextRequest) {
  try {
    const sesi = cekPeran(req, ['Owner', 'Staff', 'Customer']);
    const hasil = await pesananService.daftarPesananPengguna(sesi.id);
    return NextResponse.json({
      status: 'success',
      data: hasil,
    });
  } catch (error) {
    return tanganiGalat(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const sesi = cekPeran(req, ['Owner', 'Staff', 'Customer']);
    const rawBody = await req.json();

    // Normalisasi payload agar fleksibel
    const body: any = { ...rawBody };
    if (body.jenisPesanan && !body.metode) {
      body.metode = body.jenisPesanan === 'Kirim' ? 'Kirim' : 'AmbilDiToko';
    }
    if (body.metode === 'Ambil di toko') {
      body.metode = 'AmbilDiToko';
    }
    if (Array.isArray(body.items)) {
      body.items = body.items.map((i: any) => ({
        idVarian: Number(i.idVarian || i.idProduk),
        qty: Number(i.qty || i.kuantitas || 1),
      }));
    }
    if (body.teleponPenerima && !body.telepon) {
      body.telepon = body.teleponPenerima;
    }
    if (body.alamatTujuan && !body.alamat) {
      body.alamat = body.alamatTujuan;
    }
    if (body.kotaTujuan && !body.kota) {
      body.kota = body.kotaTujuan;
    }

    const parsed = buatPesananSchema.parse(body);

    const hasil = await pesananService.buatPesanan({
      ...parsed,
      idPengguna: sesi.id,
    });

    return NextResponse.json(
      {
        status: 'success',
        pesan: 'Pesanan berhasil dibuat',
        data: hasil,
      },
      { status: 201 }
    );
  } catch (error) {
    return tanganiGalat(error);
  }
}
