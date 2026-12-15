import { prisma } from '../db';
import { Prisma } from '@prisma/client';
import { lepaskanReservasiKedaluwarsa } from './PersediaanRepository';

export interface FilterKatalog {
  kategori?: string;
  cari?: string;
  halaman?: number;
  limit?: number;
  favorit?: boolean;
  urutkan?: 'terbaru' | 'terlaris' | 'harga-asc' | 'harga-desc';
}

export class ProdukRepository {
  // Method Overloading implementation as required by PRD 12.5 & AC-32
  ambil(id: number): Promise<any | null>;
  ambil(barcode: string): Promise<any | null>;
  async ambil(kunci: number | string): Promise<any | null> {
    if (typeof kunci === 'number') {
      return this.cariBerdasarkanId(kunci);
    }
    return this.cariBerdasarkanBarcode(kunci);
  }

  private async cariBerdasarkanId(id: number) {
    return prisma.produk.findUnique({
      where: { Id_Produk: id },
      include: {
        Kategori: true,
        VarianProduk: {
          include: {
            HargaProduk: {
              orderBy: { Id_Harga_Produk: 'desc' },
              take: 1,
            },
            Persediaan: true,
          },
        },
      },
    });
  }

  private async cariBerdasarkanBarcode(barcode: string) {
    const varian = await prisma.varianProduk.findFirst({
      where: { Barcode: barcode, Status_Aktif: true },
      include: {
        Produk: {
          include: {
            Kategori: true,
          },
        },
        HargaProduk: {
          orderBy: { Id_Harga_Produk: 'desc' },
          take: 1,
        },
        Persediaan: true,
      },
    });
    if (!varian) return null;
    return {
      ...varian.Produk,
      VarianProduk: [varian],
    };
  }

  async katalog(filter: FilterKatalog) {
    await lepaskanReservasiKedaluwarsa();
    const halaman = Math.max(1, filter.halaman || 1);
    const limit = filter.limit || 15;
    const skip = (halaman - 1) * limit;

    const where: Prisma.ProdukWhereInput = {
      Status_Produk: 'Aktif',
    };

    if (filter.cari?.trim()) {
      where.Nama_Produk = {
        contains: filter.cari.trim(),
        mode: 'insensitive',
      };
    }

    if (filter.kategori?.trim() && filter.kategori.toLowerCase() !== 'semua') {
      where.Kategori = {
        Nama_Kategori: {
          equals: filter.kategori.trim(),
          mode: 'insensitive',
        },
      };
    }

    // 1. Ambil data penjualan & pesanan untuk menghitung total kuantitas terjual per produk
    const mapTerjual = new Map<number, number>();
    try {
      const [penjualanItems, pesananItems] = await Promise.all([
        prisma.detailPenjualan.findMany({
          where: {
            Penjualan: {
              Status_Penjualan: { in: ['Lunas', 'Selesai'] },
            },
          },
          select: {
            Jumlah_Item: true,
            VarianProduk: {
              select: { Id_Produk: true },
            },
          },
        }),
        prisma.detailPesanan.findMany({
          where: {
            Pesanan: {
              Status_Pesanan: { notIn: ['Dibatalkan', 'Kedaluwarsa'] },
              Penjualan: { none: {} },
            },
          },
          select: {
            Jumlah_Pesanan: true,
            VarianProduk: {
              select: { Id_Produk: true },
            },
          },
        }),
      ]);

      for (const dp of penjualanItems) {
        const idPrd = dp.VarianProduk?.Id_Produk;
        if (idPrd) {
          mapTerjual.set(idPrd, (mapTerjual.get(idPrd) || 0) + Number(dp.Jumlah_Item || 0));
        }
      }
      for (const dps of pesananItems) {
        const idPrd = dps.VarianProduk?.Id_Produk;
        if (idPrd) {
          mapTerjual.set(idPrd, (mapTerjual.get(idPrd) || 0) + Number(dps.Jumlah_Pesanan || 0));
        }
      }
    } catch (err) {
      console.error('Error saat menghitung total terjual produk:', err);
    }

    const isSortTerlaris = filter.favorit || filter.urutkan === 'terlaris';

    // Jika filter favorit atau urutkan terlaris: ambil semua produk yang cocok untuk diurutkan berdasarkan penjualan
    if (isSortTerlaris) {
      const allMatching = await prisma.produk.findMany({
        where,
        include: {
          Kategori: true,
          VarianProduk: {
            where: { Status_Aktif: true },
            include: {
              HargaProduk: {
                orderBy: { Id_Harga_Produk: 'desc' },
                take: 1,
              },
              Persediaan: true,
            },
          },
        },
      });

      let mapped = allMatching.map((p) => {
        const varian = p.VarianProduk[0];
        const hargaAktif = varian?.HargaProduk[0]?.Harga_Jual ? Number(varian.HargaProduk[0].Harga_Jual) : 0;
        const hargaPromo = varian?.HargaProduk[0]?.Harga_Promo ? Number(varian.HargaProduk[0].Harga_Promo) : null;
        const stokTersedia = varian?.Persediaan[0]?.Stok_Tersedia ? Number(varian.Persediaan[0].Stok_Tersedia) : 0;
        const totalTerjual = mapTerjual.get(p.Id_Produk) || 0;

        return {
          idProduk: p.Id_Produk,
          idVarian: varian?.Id_Varian ?? null,
          kodeProduk: p.Kode_Produk,
          namaProduk: p.Nama_Produk,
          kategori: p.Kategori?.Nama_Kategori ?? 'Lainnya',
          deskripsi: p.Deskripsi_Produk,
          foto: p.Foto_Produk,
          harga: hargaAktif,
          hargaPromo: hargaPromo,
          stok: stokTersedia,
          statusStok: stokTersedia > 0 ? 'Tersedia' : 'Stok habis',
          totalTerjual,
        };
      });

      // Jika filter favorit: utamakan produk yang pernah dibeli oleh pelanggan
      if (filter.favorit) {
        const adaYangTerjual = mapped.some((p) => (p.totalTerjual || 0) > 0);
        if (adaYangTerjual) {
          // Hanya tampilkan produk yang sudah dibeli pelanggan
          mapped = mapped.filter((p) => (p.totalTerjual || 0) > 0);
        }
      }

      // Urutkan dari yang paling banyak dibeli pelanggan (terlaris)
      mapped.sort((a, b) => {
        const diff = (b.totalTerjual || 0) - (a.totalTerjual || 0);
        if (diff !== 0) return diff;
        return b.idProduk - a.idProduk;
      });

      const total = mapped.length;
      const paginatedItems = mapped.slice(skip, skip + limit);

      return {
        total,
        halaman,
        totalHalaman: Math.ceil(total / limit),
        items: paginatedItems,
      };
    }

    const [total, items] = await Promise.all([
      prisma.produk.count({ where }),
      prisma.produk.findMany({
        where,
        skip,
        take: limit,
        orderBy: { Id_Produk: 'desc' },
        include: {
          Kategori: true,
          VarianProduk: {
            where: { Status_Aktif: true },
            include: {
              HargaProduk: {
                orderBy: { Id_Harga_Produk: 'desc' },
                take: 1,
              },
              Persediaan: true,
            },
          },
        },
      }),
    ]);

    return {
      total,
      halaman,
      totalHalaman: Math.ceil(total / limit),
      items: items.map((p) => {
        const varian = p.VarianProduk[0];
        const hargaAktif = varian?.HargaProduk[0]?.Harga_Jual ? Number(varian.HargaProduk[0].Harga_Jual) : 0;
        const hargaPromo = varian?.HargaProduk[0]?.Harga_Promo ? Number(varian.HargaProduk[0].Harga_Promo) : null;
        const stokTersedia = varian?.Persediaan[0]?.Stok_Tersedia ? Number(varian.Persediaan[0].Stok_Tersedia) : 0;
        const totalTerjual = mapTerjual.get(p.Id_Produk) || 0;

        return {
          idProduk: p.Id_Produk,
          idVarian: varian?.Id_Varian ?? null,
          kodeProduk: p.Kode_Produk,
          namaProduk: p.Nama_Produk,
          kategori: p.Kategori?.Nama_Kategori ?? 'Lainnya',
          deskripsi: p.Deskripsi_Produk,
          foto: p.Foto_Produk,
          harga: hargaAktif,
          hargaPromo: hargaPromo,
          stok: stokTersedia,
          statusStok: stokTersedia > 0 ? 'Tersedia' : 'Stok habis',
          totalTerjual,
        };
      }),
    };
  }
}
