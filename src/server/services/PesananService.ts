import { prisma } from '../db';
import { PesananRepository } from '../repositories/PesananRepository';
import { PersediaanRepository } from '../repositories/PersediaanRepository';
import { AuditRepository } from '../repositories/AuditRepository';
import { ValidasiError, TidakDitemukanError, StokTidakCukupError, OtorisasiError, KonflikError } from '../errors/AppError';
import { SerahTerima, KirimKurir, AmbilDiToko } from '../domain/SerahTerima';
import { SesiPengguna } from './AuthService';

export interface ItemKeranjangInput {
  idVarian: number;
  qty: number;
}

export class PesananService {
  constructor(
    private readonly pesananRepo: PesananRepository = new PesananRepository(),
    private readonly persediaanRepo: PersediaanRepository = new PersediaanRepository(),
    private readonly auditRepo: AuditRepository = new AuditRepository()
  ) {}

  async cekKeranjang(items: ItemKeranjangInput[]) {
    if (!items || items.length === 0) {
      throw new ValidasiError("ERR-ORD-01", "Keranjang kosong");
    }

    const hasil = [];
    for (const item of items) {
      const persediaan = await this.persediaanRepo.ambilBerdasarkanVarian(item.idVarian);
      if (!persediaan) {
        throw new TidakDitemukanError("ERR-PRD-02", `Varian produk #${item.idVarian} tidak ditemukan`);
      }

      const stokTersedia = Number(persediaan.Stok_Tersedia);
      const nama = persediaan.VarianProduk?.Produk?.Nama_Produk ?? 'Produk';

      if (stokTersedia <= 0) {
        throw new ValidasiError("ERR-STK-01", `Stok habis untuk ${nama}`);
      }

      if (item.qty > stokTersedia) {
        throw new StokTidakCukupError(item.idVarian, nama, stokTersedia);
      }

      hasil.push({
        idVarian: item.idVarian,
        namaProduk: nama,
        stokTersedia,
        cukup: true,
      });
    }

    return { valid: true, items: hasil };
  }

  async buatPesanan(input: {
    items: ItemKeranjangInput[];
    metode: 'AmbilDiToko' | 'Kirim';
    metodePembayaran?: string;
    idPengguna?: number;
    namaPenerima?: string;
    telepon?: string;
    alamat?: string;
    kota?: string;
    catatan?: string;
  }) {
    if (!input.items || input.items.length === 0) {
      throw new ValidasiError("ERR-ORD-01", "Keranjang pesanan tidak boleh kosong");
    }

    // Validasi Serah Terima
    const serahTerima: SerahTerima =
      input.metode === 'Kirim'
        ? new KirimKurir({
            nama: input.namaPenerima || '',
            telepon: input.telepon || '',
            alamat: input.alamat || '',
            kota: input.kota || '',
          })
        : new AmbilDiToko();

    serahTerima.validasi();

    // Pastikan data pelanggan terhubung dengan akun pengguna jika login
    let idPelanggan = 1; // Default Pelanggan Umum
    let namaPemesan = input.namaPenerima?.trim() || '';
    let telpPemesan = input.telepon?.trim() || '';

    if (input.idPengguna) {
      const userRec = await prisma.pengguna.findUnique({
        where: { Id_Pengguna: input.idPengguna },
        select: { Nama_Pengguna: true, No_Telp: true },
      });
      if (userRec) {
        if (!namaPemesan) namaPemesan = userRec.Nama_Pengguna;
        if (!telpPemesan) telpPemesan = userRec.No_Telp || '';
      }
    }

    if (namaPemesan) {
      const pel = await prisma.pelanggan.create({
        data: {
          Nama_Pelanggan: namaPemesan,
          No_Telp: telpPemesan || undefined,
          Jalan: input.alamat?.trim(),
          Kota: input.kota?.trim(),
          Jenis_Pelanggan: input.idPengguna ? 'Terdaftar' : 'Umum',
        },
      });
      idPelanggan = pel.Id_Pelanggan;
    }

    // Re-check stok dan ambil harga aktif
    const detailItems: {
      idVarian: number;
      namaProduk: string;
      jumlah: number;
      hargaSatuan: number;
      subtotal: number;
    }[] = [];
    let totalPesanan = 0;

    for (const it of input.items) {
      const persediaan = await this.persediaanRepo.ambilBerdasarkanVarian(it.idVarian);
      if (!persediaan) {
        throw new TidakDitemukanError("ERR-PRD-02", `Produk #${it.idVarian} tidak ditemukan`);
      }
      const stokTersedia = Number(persediaan.Stok_Tersedia);
      const nama = persediaan.VarianProduk?.Produk?.Nama_Produk ?? 'Produk';

      if (it.qty > stokTersedia) {
        throw new StokTidakCukupError(it.idVarian, nama, stokTersedia);
      }

      // Ambil harga aktif
      const hargaAktifRec = await prisma.hargaProduk.findFirst({
        where: { Id_Varian: it.idVarian },
        orderBy: { Id_Harga_Produk: 'desc' },
      });
      const hargaSatuan = hargaAktifRec ? Number(hargaAktifRec.Harga_Jual) : 0;
      const subtotal = it.qty * hargaSatuan;
      totalPesanan += subtotal;

      detailItems.push({
        idVarian: it.idVarian,
        namaProduk: nama,
        jumlah: it.qty,
        hargaSatuan,
        subtotal,
      });
    }

    const kodePesanan = `PSN-${Date.now().toString().slice(-8)}`;
    const defaultCabangId = Number(process.env.DEFAULT_CABANG_ID) || 1;
    const catatanFinal = [
      input.metodePembayaran ? `Pembayaran: ${input.metodePembayaran}` : '',
      input.catatan?.trim() || '',
    ]
      .filter(Boolean)
      .join(' | ');

    // Simpan pesanan dengan status 'Baru' (PRD 11.4: stok BELUM berkurang)
    const pesanan = await prisma.$transaction(async (tx) => {
      return this.pesananRepo.buat(tx, {
        kodePesanan,
        idPelanggan,
        idPengguna: input.idPengguna ?? null,
        idCabang: defaultCabangId,
        catatan: catatanFinal || undefined,
        namaPenerima: namaPemesan || input.namaPenerima,
        alamat: input.alamat,
        kota: input.kota,
        totalPesanan,
        statusPesanan: 'Baru',
        items: detailItems,
      });
    });

    // Susun template pesan WhatsApp sesuai format konfirmasi pesanan
    const barisItem = detailItems
      .map(
        (it, idx) =>
          `${idx + 1}. ${it.namaProduk} x${it.jumlah} = Rp ${it.subtotal.toLocaleString('id-ID')}`
      )
      .join('\n');

    const infoPembayaran = input.metodePembayaran ? `\nMetode Pembayaran: ${input.metodePembayaran}` : '';
    const pesanWa =
      `Halo Roti Sahabat, saya ingin memesan (No. Pesanan #${pesanan.Kode_Pesanan}):\n` +
      `${barisItem}\n` +
      `Estimasi total: Rp ${totalPesanan.toLocaleString('id-ID')}${infoPembayaran}\n` +
      `Mohon konfirmasi ketersediaan dan pembayaran. Terima kasih.`;

    const noWaToko = process.env.TOKO_WHATSAPP || '6285799402313';
    const waUrl = `https://wa.me/${noWaToko}?text=${encodeURIComponent(pesanWa)}`;

    return {
      idPesanan: pesanan.Id_Pesanan,
      kodePesanan: pesanan.Kode_Pesanan,
      totalEstimasi: totalPesanan,
      status: pesanan.Status_Pesanan,
      waUrl,
      pesanWa,
      items: detailItems,
    };
  }

  async ambilRingkasan(idPesanan: number, sesi?: SesiPengguna) {
    const pesanan = await this.pesananRepo.ambilBerdasarkanId(idPesanan);
    if (!pesanan) {
      throw new TidakDitemukanError("ERR-ORD-02", "Pesanan tidak ditemukan");
    }

    if (sesi && sesi.peran.toLowerCase() === 'customer' && pesanan.Id_Pengguna !== sesi.id) {
      throw new OtorisasiError("ERR-ACC-01", "Anda tidak memiliki izin untuk mengakses pesanan ini");
    }

    const itemsMapped = pesanan.DetailPesanan.map((d) => ({
      idVarian: d.Id_Varian,
      namaProduk: d.VarianProduk.Produk.Nama_Produk,
      jumlah: d.Jumlah_Pesanan,
      kuantitas: d.Jumlah_Pesanan,
      harga: Number(d.Harga_Satuan),
      hargaSatuan: Number(d.Harga_Satuan),
      subtotal: Number(d.Jumlah_Pesanan) * Number(d.Harga_Satuan),
    }));

    const barisItem = itemsMapped
      .map(
        (it, idx) =>
          `${idx + 1}. ${it.namaProduk} x${it.jumlah} = Rp ${it.subtotal.toLocaleString('id-ID')}`
      )
      .join('\n');

    const pesanWa =
      `Halo Roti Sahabat, saya ingin memesan (No. Pesanan #${pesanan.Kode_Pesanan}):\n` +
      `${barisItem}\n` +
      `Estimasi total: Rp ${Number(pesanan.Total_Pesanan).toLocaleString('id-ID')}\n` +
      `Mohon konfirmasi ketersediaan dan pembayaran. Terima kasih.`;

    const noWaToko = process.env.TOKO_WHATSAPP || '6285799402313';
    const waUrl = `https://wa.me/${noWaToko}?text=${encodeURIComponent(pesanWa)}`;

    const matchPembayaran = pesanan.Catatan_Pesanan?.match(/Pembayaran:\s*([^|]+)/i);
    const metodePembayaran = matchPembayaran?.[1]?.trim() || null;
    const teleponPenerima = pesanan.Pelanggan?.No_Telp || pesanan.Pengguna?.No_Telp || '';
    const namaPenerima = pesanan.Nama_Penerima || pesanan.Pelanggan?.Nama_Pelanggan || '';
    const alamatTujuan = pesanan.Alamat || pesanan.Pelanggan?.Jalan || '';
    const kotaTujuan = pesanan.Kota_Pengiriman || pesanan.Pelanggan?.Kota || 'Kebumen';

    return {
      idPesanan: pesanan.Id_Pesanan,
      kodePesanan: pesanan.Kode_Pesanan,
      nomorPesanan: pesanan.Kode_Pesanan,
      tanggal: pesanan.Tanggal_Pesanan,
      tanggalPesanan: pesanan.Tanggal_Pesanan,
      status: pesanan.Status_Pesanan,
      jenisPesanan: pesanan.Alamat || Number(pesanan.Biaya_Pengiriman) > 0 ? 'Kirim' : 'Ambil di toko',
      totalPesanan: Number(pesanan.Total_Pesanan),
      totalEstimasi: Number(pesanan.Total_Pesanan),
      biayaPengiriman: Number(pesanan.Biaya_Pengiriman),
      namaPenerima,
      teleponPenerima,
      telepon: teleponPenerima,
      alamatTujuan,
      kotaTujuan,
      kota: kotaTujuan,
      catatan: pesanan.Catatan_Pesanan ?? null,
      metodePembayaran,
      pesanWa,
      waUrl,
      whatsappUrl: waUrl,
      items: itemsMapped,
    };
  }

  async daftarPesananMasuk(status?: string) {
    return this.pesananRepo.daftar(status);
  }

  async hapusPesananMasuk(idPesanan: number, pengguna: SesiPengguna) {
    const peranLower = (pengguna.peran || '').toLowerCase();
    if (!peranLower.includes('owner') && !peranLower.includes('super admin')) {
      throw new OtorisasiError("ERR-ACC-01", "Hanya Owner yang berhak menghapus pesanan masuk");
    }

    if (!Number.isInteger(idPesanan) || idPesanan <= 0) {
      throw new ValidasiError("ERR-ORD-02", "ID pesanan tidak valid");
    }

    const pesanan = await prisma.pesanan.findUnique({
      where: { Id_Pesanan: idPesanan },
      include: {
        Penjualan: { select: { Id_Penjualan: true }, take: 1 },
        Pengiriman: { select: { Id_Pengiriman: true }, take: 1 },
      },
    });

    if (!pesanan) {
      throw new TidakDitemukanError("ERR-ORD-02", "Pesanan tidak ditemukan");
    }

    if (
      pesanan.Status_Pesanan !== 'Baru' ||
      pesanan.Penjualan.length > 0 ||
      pesanan.Pengiriman.length > 0
    ) {
      throw new KonflikError(
        "ERR-ORD-04",
        "Pesanan yang sudah diproses menjadi transaksi atau pengiriman tidak dapat dihapus"
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.detailPesanan.deleteMany({
        where: { Id_Pesanan: idPesanan },
      });

      await tx.pesanan.delete({
        where: { Id_Pesanan: idPesanan },
      });

      await this.auditRepo.catat(
        tx,
        'ORDER_DELETED',
        pengguna.id,
        'PESANAN',
        idPesanan,
        JSON.stringify({
          kodePesanan: pesanan.Kode_Pesanan,
          status: pesanan.Status_Pesanan,
          totalPesanan: Number(pesanan.Total_Pesanan),
        }),
        undefined,
        `Pesanan masuk #${pesanan.Kode_Pesanan} dihapus oleh Owner (${pengguna.username})`
      );
    });

    return {
      idPesanan,
      kodePesanan: pesanan.Kode_Pesanan,
      message: `Pesanan ${pesanan.Kode_Pesanan} berhasil dihapus`,
    };
  }

  async daftarPesananPengguna(idPengguna: number) {
    const list = await this.pesananRepo.daftarBerdasarkanPengguna(idPengguna);
    return list.map((p) => ({
      idPesanan: p.Id_Pesanan,
      kodePesanan: p.Kode_Pesanan,
      nomorPesanan: p.Kode_Pesanan,
      tanggalPesanan: p.Tanggal_Pesanan,
      status: p.Status_Pesanan,
      totalPesanan: Number(p.Total_Pesanan),
      jenisPesanan: p.Alamat || Number(p.Biaya_Pengiriman) > 0 ? 'Kirim' : 'Ambil di toko',
      namaPenerima: p.Nama_Penerima,
      alamat: p.Alamat,
      kota: p.Kota_Pengiriman,
      catatan: p.Catatan_Pesanan,
      nomorResi: p.Pengiriman?.[0]?.Nomor_Resi ?? null,
      statusPengiriman: p.Pengiriman?.[0]?.Status_Pengiriman ?? null,
      items: p.DetailPesanan.map((d) => ({
        idVarian: d.Id_Varian,
        namaProduk: d.VarianProduk.Produk.Nama_Produk,
        kuantitas: d.Jumlah_Pesanan,
        hargaSatuan: Number(d.Harga_Satuan),
        subtotal: Number(d.Jumlah_Pesanan) * Number(d.Harga_Satuan),
      })),
    }));
  }
}
