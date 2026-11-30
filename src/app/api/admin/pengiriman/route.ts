import { NextRequest, NextResponse } from 'next/server';
import { PengirimanService } from '@/server/services/PengirimanService';
import { cekPeran } from '@/server/http/authMiddleware';
import { tanganiGalat } from '@/server/http/tanganiGalat';

const pengirimanService = new PengirimanService();

export async function GET(req: NextRequest) {
  try {
    cekPeran(req, ['Owner', 'Staff']);
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') || undefined;
    const cari = searchParams.get('cari') || undefined;

    const list = await pengirimanService.daftar({ status, cari });

    const mapped = list.map((p) => {
      const itemsMapped =
        p.DetailPengiriman && p.DetailPengiriman.length > 0
          ? p.DetailPengiriman.map((d: any) => ({
              namaProduk: d.VarianProduk?.Produk?.Nama_Produk || 'Item Roti',
              kuantitas: d.Jumlah_Dikirim,
            }))
          : (p.Pesanan as any)?.DetailPesanan?.map((d: any) => ({
              namaProduk: d.VarianProduk?.Produk?.Nama_Produk || 'Item Roti',
              kuantitas: d.Jumlah_Pesanan,
            })) || [];

      return {
        idPengiriman: p.Id_Pengiriman,
        nomorResi: p.Nomor_Resi,
        idPesanan: p.Id_Pesanan,
        kodePesanan: p.Pesanan?.Kode_Pesanan ?? null,
        kurir: p.Kurir?.Nama_Kurir ?? 'Kurir Internal',
        namaKurir: p.Kurir?.Nama_Kurir ?? 'Kurir Internal',
        namaPenerima: p.Nama_Penerima || p.Pesanan?.Nama_Penerima || 'Pelanggan',
        teleponPenerima: (p.Pesanan as any)?.Pelanggan?.No_Telp || (p.Pesanan as any)?.teleponPenerima || '-',
        alamatAsal: p.Alamat_Asal || 'Toko Roti Sahabat, Kebumen',
        alamatTujuan: p.Alamat_Tujuan,
        kotaTujuan: p.Pesanan?.Kota_Pengiriman || 'Kebumen',
        status: p.Status_Pengiriman,
        statusPengiriman: p.Status_Pengiriman,
        biaya: Number(p.Biaya_Pengiriman),
        tanggalKirim: p.Tanggal_Pengiriman,
        tanggalEstimasi: p.Tanggal_Estimasi,
        tanggalDiterima: p.Tanggal_Diterima,
        items: itemsMapped,
        isDummy: true,
      };
    });

    return NextResponse.json({
      status: 'success',
      data: mapped,
    });
  } catch (error) {
    return tanganiGalat(error);
  }
}
