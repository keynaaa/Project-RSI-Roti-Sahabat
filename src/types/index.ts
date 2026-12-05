export interface ProdukItem {
  idProduk: number;
  idVarian: number;
  namaProduk: number | string;
  kategori: string;
  harga: number;
  stok: number;
  foto?: string;
  deskripsi?: string;
  berat?: number;
  statusProduk?: string;
  totalTerjual?: number;
}

export interface CartItem {
  idProduk: number;
  idVarian: number;
  namaProduk: string;
  harga: number;
  stokTersedia: number;
  kuantitas: number;
  foto?: string;
}

export interface UserSession {
  id: number;
  username: string;
  namaLengkap: string;
  email?: string;
  noTelp?: string | null;
  peran: 'Owner' | 'Staff' | 'Customer' | string;
}

export interface PesananResponse {
  idPesanan: number;
  nomorPesanan: string;
  totalEstimasi: number;
  whatsappUrl?: string;
  items: {
    namaProduk: string;
    harga: number;
    kuantitas: number;
    subtotal: number;
  }[];
}

export interface RiwayatHargaItem {
  idRiwayat: number;
  hargaLama: number;
  hargaBaru: number;
  selisih: number;
  tanggalUbah: string;
  namaPengubah: string;
}

export interface PengirimanItem {
  idPengiriman: number;
  nomorResi: string;
  namaPenerima: string;
  teleponPenerima: string;
  alamatTujuan: string;
  kotaTujuan: string;
  namaKurir: string;
  statusPengiriman: 'Diproses' | 'Dikirim' | 'Terkirim';
  tanggalKirim?: string;
  tanggalTiba?: string;
  ongkir: number;
}