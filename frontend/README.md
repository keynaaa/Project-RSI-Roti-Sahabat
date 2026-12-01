# Frontend Toko Roti Sahabat Kebumen (PRD v1.2)

Aplikasi frontend untuk **Katalog Digital dan Kasir Toko Roti Sahabat**, dibangun dengan **Next.js 14**, **Tailwind CSS**, **Lucide Icons**, dan **shadcn/ui-inspired components**.

---

## 🎨 Identitas Visual & Desain (PRD Bagian 10 & 20)

- **Warna Utama (Primary)**: `#6B2868` (Ungu tua untuk judul, menu aktif, dan tombol pil utama)
- **Warna Sekunder (Secondary)**: `#25D366` (Hijau WhatsApp untuk tombol konfirmasi WhatsApp dan status sukses)
- **Warna Tersier (Tertiary)**: `#F1E5F5` (Lavender muda untuk banner berpola roti, kartu kontak, dan border)
- **Warna Netral (Neutral)**: `#2D1832` (Teks gelap dan tombol inverted)
- **Tipografi**: Plus Jakarta Sans via `next/font/google`
- **Sudut Lengkung**: Sudut sangat membulat (24px - 32px / `rounded-3xl`)

---

## 🚀 Fitur & Peta Halaman Lengkap

### 1. Halaman Publik (Tanpa Login)
| Layar | Rute | Keterangan Fitur |
|:---|:---|:---|
| **Beranda** | `/` | Banner lavender slogan *Fresh • Enak • Terpercaya*, menu favorit, kartu kategori, cuplikan lokasi |
| **Katalog** | `/katalog` (SCR-03) | Pencarian teks, filter chip kategori, kartu produk, label stok (*Tersedia*/*Habis*), SWR polling setiap 5 detik |
| **Favorit** | `/favorit` | Menu pilihan terfavorit dengan judul pil ungu berikon hati |
| **Detail Produk** | `/produk/[id]` (SCR-04) | 2 kolom (foto besar + detail), stepper kuantitas dibatasi stok fisik, tombol tambah ke keranjang |
| **Keranjang** | `/keranjang` (SCR-07) | Zustand persist storage, pilihan *Ambil di Toko* vs *Kirim Kurir*, estimasi total, form data penerima |
| **Sukses Pesanan** | `/pesanan/[id]` (SCR-12) | Rincian pesanan, tombol hijau WhatsApp langsung membuka chat toko dengan teks pesanan terstruktur |
| **Lacak Pesanan** | `/lacak` (SCR-16) | Lacak status pengiriman via resi (Diproses $\rightarrow$ Dikirim $\rightarrow$ Terkirim) dengan data pribadi tersamarkan |
| **Kontak & Lokasi** | `/kontak` (SCR-08) | Panel alamat Kebumen, tombol Google Maps, kapsul WhatsApp dan Instagram |
| **Tentang Kami** | `/tentang-kami` | Cerita dapur toko roti, 3 kartu nilai (*Fresh, Enak, Terpercaya*) |
| **Login Pengguna** | `/login` (SCR-01) | Form login Staff/Owner, toggle kata sandi mata, centang ingat saya |

### 2. Halaman Pengelolaan (Staff & Owner)
| Layar | Rute | Hak Akses | Keterangan Fitur |
|:---|:---|:---|:---|
| **Dasbor** | `/admin` (SCR-02) | Staff, Owner | Salam pengguna, kartu metrik (pesanan baru, transaksi hari ini, stok menipis, omzet hari ini khusus Owner) |
| **Kelola Produk** | `/admin/produk` (SCR-11) | Staff, Owner | Tabel produk, pencarian, filter, ubah data, ubah harga, hapus produk (khusus Owner) |
| **Tambah Produk** | `/admin/produk/tambah` (SCR-05) | Staff, Owner | Form 2 kolom (foto, nama, kategori, harga, stok, deskripsi) + Modal Pratinjau Katalog |
| **Ubah Data Produk** | `/admin/produk/[id]/ubah` (SCR-05) | Staff, Owner | Form perbarui informasi produk (harga diubah terpisah di SCR-06) |
| **Ubah Harga & Riwayat**| `/admin/produk/[id]/harga` (SCR-06) | Staff, Owner | Input harga baru, perhitungan selisih (+Rp/-Rp), tabel riwayat perubahan harga |
| **Pesanan Masuk** | `/admin/pesanan` (SCR-13) | Staff, Owner | Tabel pesanan berstatus Baru, tombol *Proses di Kasir*, tombol hubungi WhatsApp |
| **Kasir POS** | `/admin/kasir` (SCR-09) | Staff, Owner | 2 panel (grid produk ketuk + keranjang kasir), diskon (nominal/%), kembalian otomatis, simpan transaksi & cetak struk |
| **Riwayat Transaksi** | `/admin/transaksi` (SCR-14) | Staff, Owner | Riwayat penjualan, cetak ulang struk, pembatalan transaksi dengan pengembalian stok (khusus Owner) |
| **Pengiriman Dummy** | `/admin/pengiriman` (SCR-15) | Staff, Owner | Update status bertahap (Diproses $\rightarrow$ Dikirim $\rightarrow$ Terkirim), cetak label, kirim info resi via WhatsApp |
| **Laporan Penjualan** | `/admin/laporan` (SCR-10) | **Owner Saja** | Filter rentang tanggal & quick filter (Harian/Bulanan/Tahunan), kartu omzet, grafik batang Recharts, tabel per produk |
| **Audit Log** | `/admin/audit-log` (SCR-17) | **Owner Saja** | Jejak audit keamanan sistem (login, perubahan harga, transaksi, akses ditolak) |

---

## 🛠️ Cara Menjalankan

### 1. Pastikan Backend Aktif
Pastikan backend di folder utama (`E:\SEM 3\RSI\project_roti_shbt`) sudah berjalan di port 3000:
```cmd
npm run dev
```

### 2. Jalankan Frontend
Buka terminal baru di folder `frontend`:
```cmd
cd frontend
npm run dev
```
Aplikasi frontend akan aktif di: **`http://localhost:3001`**

*(Semua panggilan API ke `/api/*` secara otomatis diproksikan ke backend di `http://localhost:3000/api/*` melalui Next.js rewrites).*
