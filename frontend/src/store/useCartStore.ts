import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { CartItem } from '@/types';

interface CartState {
  items: CartItem[];
  tambahItem: (item: Omit<CartItem, 'kuantitas'>, qty?: number) => boolean;
  kurangiItem: (idVarian: number) => void;
  ubahKuantitas: (idVarian: number, qty: number) => void;
  hapusItem: (idVarian: number) => void;
  kosongkanKeranjang: () => void;
  hitungTotal: () => number;
  hitungJumlahItem: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],

      tambahItem: (item, qty = 1) => {
        const { items } = get();
        const targetId = Number(item.idVarian || item.idProduk);
        const existing = items.find((i) => Number(i.idVarian || i.idProduk) === targetId);
        const currentQty = existing ? existing.kuantitas : 0;
        const targetQty = currentQty + qty;

        const maxStok = Number(item.stokTersedia) > 0 ? Number(item.stokTersedia) : 999;
        if (targetQty > maxStok) {
          return false; // melebihi batas stok
        }

        if (existing) {
          set({
            items: items.map((i) =>
              Number(i.idVarian || i.idProduk) === targetId
                ? { ...i, kuantitas: targetQty }
                : i
            ),
          });
        } else {
          set({
            items: [...items, { ...item, idVarian: targetId, kuantitas: qty }],
          });
        }
        return true;
      },

      kurangiItem: (idVarian: number) => {
        const { items } = get();
        const targetId = Number(idVarian);
        const existing = items.find((i) => Number(i.idVarian || i.idProduk) === targetId);
        if (!existing) return;

        if (existing.kuantitas > 1) {
          set({
            items: items.map((i) =>
              Number(i.idVarian || i.idProduk) === targetId
                ? { ...i, kuantitas: i.kuantitas - 1 }
                : i
            ),
          });
        } else {
          set({
            items: items.filter((i) => Number(i.idVarian || i.idProduk) !== targetId),
          });
        }
      },

      ubahKuantitas: (idVarian: number, qty: number) => {
        const { items } = get();
        const targetId = Number(idVarian);
        if (qty <= 0) {
          set({ items: items.filter((i) => Number(i.idVarian || i.idProduk) !== targetId) });
          return;
        }

        set({
          items: items.map((i) => {
            if (Number(i.idVarian || i.idProduk) === targetId) {
              const maxStok = Number(i.stokTersedia) > 0 ? Number(i.stokTersedia) : 999;
              const safeQty = Math.min(qty, maxStok);
              return { ...i, kuantitas: safeQty };
            }
            return i;
          }),
        });
      },

      hapusItem: (idVarian: number) => {
        const targetId = Number(idVarian);
        set({
          items: get().items.filter((i) => Number(i.idVarian || i.idProduk) !== targetId),
        });
      },

      kosongkanKeranjang: () => {
        set({ items: [] });
      },

      hitungTotal: () => {
        return get().items.reduce((total, item) => total + item.harga * item.kuantitas, 0);
      },

      hitungJumlahItem: () => {
        return get().items.reduce((total, item) => total + item.kuantitas, 0);
      },
    }),
    {
      name: 'roti_sahabat_cart_storage',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
