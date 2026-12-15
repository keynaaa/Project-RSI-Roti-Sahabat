import { readFileSync, existsSync } from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

// Muat .env secara manual agar node scripts/seed.mjs langsung jalan tanpa dotenv
const envPath = path.join(process.cwd(), '.env');
if (!process.env.DATABASE_URL && existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    let val = trimmed.slice(idx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

const prisma = new PrismaClient();

async function ensurePengguna({ nama, username, email, password, noTelp, namaPeran, deskripsiPeran }) {
  let pengguna = await prisma.pengguna.findUnique({ where: { Username: username } });
  const passwordHash = await bcrypt.hash(password, 10);

  if (!pengguna) {
    pengguna = await prisma.pengguna.create({
      data: {
        Nama_Pengguna: nama,
        Username: username,
        Email: email,
        Password_Hash: passwordHash,
        No_Telp: noTelp,
        Status_Aktif: true,
      },
    });
  }

  const peranAda = await prisma.peran.findFirst({
    where: { Id_Pengguna: pengguna.Id_Pengguna, Nama_Peran: namaPeran },
  });
  if (!peranAda) {
    await prisma.peran.create({
      data: {
        Id_Pengguna: pengguna.Id_Pengguna,
        Nama_Peran: namaPeran,
        Deskripsi_Peran: deskripsiPeran,
        Status_Aktif: true,
      },
    });
  }

  return pengguna;
}

async function main() {
  console.log('Memulai seed data awal Roti Sahabat...');

  // 1. Akun Owner & Staff Operasional
  const owner = await ensurePengguna({
    nama: 'Pemilik Roti Sahabat',
    username: 'owner',
    email: 'owner@rotisahabat.test',
    password: 'Owner123!',
    noTelp: '081200000001',
    namaPeran: 'Super Admin',
    deskripsiPeran: 'Mengelola seluruh data usaha',
  });

  await ensurePengguna({
    nama: 'Admin Operasional',
    username: 'adminops',
    email: 'admin@rotisahabat.test',
    password: 'Staff123!',
    noTelp: '081200000002',
    namaPeran: 'Admin Operasional',
    deskripsiPeran: 'Mengelola kegiatan operasional',
  });

  // 2. Cabang & Gudang Default
  let cabang = await prisma.cabang.findUnique({ where: { Kode_Cabang: 'CBG001' } });
  if (!cabang) {
    cabang = await prisma.cabang.create({
      data: {
        Id_Pengguna: owner.Id_Pengguna,
        Kode_Cabang: 'CBG001',
        Nama_Cabang: 'Cabang Utama',
        Alamat: 'Jl. Pemuda, Kebumen',
        No_Telepon: '0287000000',
        Nama_Penanggung_Jawab: 'Pemilik Roti Sahabat',
        Tanggal_Dibuka: new Date('2024-01-01'),
        Status_Cabang: 'Aktif',
      },
    });
  }

  let gudang = await prisma.gudang.findFirst({ where: { Id_Cabang: cabang.Id_Cabang } });
  if (!gudang) {
    gudang = await prisma.gudang.create({
      data: {
        Id_Cabang: cabang.Id_Cabang,
        Nama_Gudang: 'Gudang Utama',
        Jenis_Gudang: 'Bahan Baku dan Produk',
        Kapasitas_Gudang: 1000,
        Status_Operasional: 'Aktif',
        Penanggung_Jawab: 'Admin Operasional',
        Kota: 'Kebumen',
      },
    });
  }

  // 3. Pelanggan Umum Default
  const pelangganUmum = await prisma.pelanggan.findFirst({
    where: { Nama_Pelanggan: 'Pelanggan Umum' },
  });
  if (!pelangganUmum) {
    await prisma.pelanggan.create({
      data: {
        Nama_Pelanggan: 'Pelanggan Umum',
        Jenis_Pelanggan: 'Umum',
        Kota: 'Kebumen',
      },
    });
  }

  // 4. Kategori Produk
  const daftarKategori = [
    { nama: 'Roti', deskripsi: 'Produk roti dan bakery' },
    { nama: 'Bolen', deskripsi: 'Aneka bolen panggang pisang & keju' },
    { nama: 'Bolu', deskripsi: 'Produk bolu dan cake' },
    { nama: 'Kue Kering', deskripsi: 'Kue kering toples dan camilan' },
    { nama: 'Lainnya', deskripsi: 'Aneka minuman dan pelengkap' },
  ];

  const kategoriMap = new Map();
  for (const k of daftarKategori) {
    let rec = await prisma.kategori.findFirst({ where: { Nama_Kategori: k.nama } });
    if (!rec) {
      rec = await prisma.kategori.create({
        data: {
          Nama_Kategori: k.nama,
          Deskripsi: k.deskripsi,
          Status_Aktif: true,
        },
      });
    }
    kategoriMap.set(k.nama, rec.Id_Kategori);
  }

  // 5. Metode Pembayaran
  const daftarMetode = [
    { nama: 'Tunai', jenis: 'Cash', deskripsi: 'Pembayaran tunai langsung di kasir' },
    { nama: 'Transfer Bank', jenis: 'Transfer', deskripsi: 'Pembayaran melalui transfer bank' },
    { nama: 'QRIS', jenis: 'Digital', deskripsi: 'Pembayaran statis / dinamis QRIS' },
  ];

  for (const m of daftarMetode) {
    const ada = await prisma.metodePembayaran.findFirst({ where: { Nama_Metode: m.nama } });
    if (!ada) {
      await prisma.metodePembayaran.create({
        data: {
          Nama_Metode: m.nama,
          Jenis_Metode: m.jenis,
          Deskripsi: m.deskripsi,
          Status_Aktif: true,
        },
      });
    }
  }

  // 6. Layanan Pengiriman / Kurir
  const daftarKurir = [
    { nama: 'Kurir Internal', jenis: 'Internal', telp: '081200000003', perusahaan: 'Roti Sahabat' },
    { nama: 'JNE', jenis: 'Ekspedisi', telp: '02129278888', perusahaan: 'JNE Express' },
    { nama: 'JNT', jenis: 'Ekspedisi', telp: '02180661888', perusahaan: 'J&T Express' },
  ];

  for (const k of daftarKurir) {
    const ada = await prisma.kurir.findFirst({ where: { Nama_Kurir: k.nama } });
    if (!ada) {
      await prisma.kurir.create({
        data: {
          Nama_Kurir: k.nama,
          Jenis_Kurir: k.jenis,
          No_Telp: k.telp,
          Nama_Perusahaan: k.perusahaan,
          Status_Kurir: 'Aktif',
        },
      });
    }
  }

  // 7. Produk, Varian, Harga & Stok Awal
  const daftarProduk = [
    {
      kodeProduk: 'PRD001',
      namaProduk: 'Roti Cokelat',
      kategori: 'Roti',
      deskripsi: 'Roti lembut isi cokelat lumer klasik',
      berat: 80,
      kodeVarian: 'VRN001',
      namaVarian: 'Satuan',
      barcode: '899000000001',
      harga: 15000,
      stok: 50,
    },
    {
      kodeProduk: 'PRD002',
      namaProduk: 'Brownies',
      kategori: 'Bolu',
      deskripsi: 'Brownies cokelat panggang kaya rasa',
      berat: 250,
      kodeVarian: 'VRN002',
      namaVarian: 'Loyang',
      barcode: '899000000002',
      harga: 50000,
      stok: 35,
    },
    {
      kodeProduk: 'PRD-ROTI02',
      namaProduk: 'Roti Keju Spesial',
      kategori: 'Roti',
      deskripsi: 'Roti lembut dengan parutan keju cheddar melimpah dan gurih',
      berat: 85,
      kodeVarian: 'VRN-ROTI02',
      namaVarian: 'Satuan',
      barcode: '899000000003',
      harga: 16000,
      stok: 40,
    },
    {
      kodeProduk: 'PRD-ROTI03',
      namaProduk: 'Roti Sobek Susu',
      kategori: 'Roti',
      deskripsi: 'Roti sobek lembut isi krim susu manis cocok untuk keluarga',
      berat: 200,
      kodeVarian: 'VRN-ROTI03',
      namaVarian: 'Satuan',
      barcode: '899000000004',
      harga: 22000,
      stok: 30,
    },
    {
      kodeProduk: 'PRD-BOLU01',
      namaProduk: 'Bolu Gulung Pandan',
      kategori: 'Bolu',
      deskripsi: 'Bolu aroma pandan suji asli isi selai srikaya lembut',
      berat: 350,
      kodeVarian: 'VRN-BOLU01',
      namaVarian: 'Loyang',
      barcode: '899000000005',
      harga: 38000,
      stok: 25,
    },
    {
      kodeProduk: 'PRD-KUE01',
      namaProduk: 'Nastar Wisman Klasik',
      kategori: 'Kue Kering',
      deskripsi: 'Nastar lumer di mulut dengan butter wisman dan selai nanas asli',
      berat: 450,
      kodeVarian: 'VRN-KUE01',
      namaVarian: 'Toples',
      barcode: '899000000006',
      harga: 65000,
      stok: 30,
    },
    {
      kodeProduk: 'PRD-BLN01',
      namaProduk: 'Bolen Pisang Cokelat',
      kategori: 'Bolen',
      deskripsi: 'Pastry renyah berlapis dengan isian pisang raja manis dan cokelat lumer',
      berat: 300,
      kodeVarian: 'VRN-BLN01',
      namaVarian: 'Kotak',
      barcode: '899000000007',
      harga: 32000,
      stok: 25,
    },
  ];

  for (const item of daftarProduk) {
    let produk = await prisma.produk.findUnique({ where: { Nama_Produk: item.namaProduk } });
    if (!produk) {
      produk = await prisma.produk.create({
        data: {
          Id_Kategori: kategoriMap.get(item.kategori) ?? null,
          Kode_Produk: item.kodeProduk,
          Nama_Produk: item.namaProduk,
          Deskripsi_Produk: item.deskripsi,
          Jenis_Produk: 'Makanan',
          Berat_Produk: item.berat,
          Status_Produk: 'Aktif',
        },
      });
    }

    let varian = await prisma.varianProduk.findUnique({ where: { Kode_Varian: item.kodeVarian } });
    if (!varian) {
      varian = await prisma.varianProduk.create({
        data: {
          Id_Produk: produk.Id_Produk,
          Kode_Varian: item.kodeVarian,
          Nama_Varian: item.namaVarian,
          Barcode: item.barcode,
          Status_Aktif: true,
        },
      });
    }

    const hargaAda = await prisma.hargaProduk.findFirst({ where: { Id_Varian: varian.Id_Varian } });
    if (!hargaAda) {
      await prisma.hargaProduk.create({
        data: {
          Id_Varian: varian.Id_Varian,
          Harga_Jual: item.harga,
          Tanggal_Dibuat: new Date(),
        },
      });
    }

    const stokAda = await prisma.persediaan.findFirst({
      where: { Id_Gudang: gudang.Id_Gudang, Id_Varian: varian.Id_Varian },
    });
    if (!stokAda) {
      await prisma.persediaan.create({
        data: {
          Id_Gudang: gudang.Id_Gudang,
          Id_Varian: varian.Id_Varian,
          Jumlah_Stok: item.stok,
          Stok_Tersedia: item.stok,
          Stok_Dipesan: 0,
          Stok_Minimum: 5,
          Stok_Maksimal: 100,
        },
      });
    }
  }

  console.log('Seed data Roti Sahabat selesai.');
  console.log('Akun bawaan -> owner / Owner123! dan adminops / Staff123!');
}

main()
  .catch((err) => {
    console.error('Gagal menjalankan seed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
