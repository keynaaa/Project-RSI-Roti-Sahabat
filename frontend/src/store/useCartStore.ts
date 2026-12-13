import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { CartItem } from '@/types';

interface CartState {
  activeUserId: number | null;
  cartsByUser: Record<string, CartItem[]>;
  items: CartItem[];
  setActiveUser: (userId: number | null) => void;
  tambahItem: (item: Omit<CartItem, 'kuantitas'>, qty?: number) => boolean;
  kurangiItem: (idVarian: number) => void;
  ubahKuantitas: (idVarian: number, qty: number, maxStokOverride?: number) => void;
  perbaruiStokItem: (stokMap: Record<number, number>) => void;
  hapusItem: (idVarian: number) => void;
  kosongkanKeranjang: () => void;
  hitungTotal: () => number;
  hitungJumlahItem: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      activeUserId: null,
      cartsByUser: {},
      items: [],

      setActiveUser: (userId: number | null) => {
        const { cartsByUser } = get();
        if (!userId) {
          set({ activeUserId: null, items: [] });
          return;
        }
        const key = String(userId);
        const userItems = cartsByUser[key] || [];
        set({ activeUserId: userId, items: userItems });
      },

      tambahItem: (item, qty = 1) => {
        const { activeUserId, cartsByUser, items } = get();
        if (!activeUserId) {
          return false;
        }
        const targetId = Number(item.idVarian || item.idProduk);
        const existing = items.find((i) => Number(i.idVarian || i.idProduk) === targetId);
        const currentQty = existing ? existing.kuantitas : 0;
        const targetQty = currentQty + qty;

        const maxStok = Math.max(0, Number(item.stokTersedia ?? 0));
        if (maxStok <= 0 || targetQty > maxStok) {
          if (existing && existing.stokTersedia !== maxStok) {
            const syncedItems = items.map((i) =>
              Number(i.idVarian || i.idProduk) === targetId
                ? { ...i, stokTersedia: maxStok }
                : i
            );
            set({
              items: syncedItems,
              cartsByUser: {
                ...cartsByUser,
                [String(activeUserId)]: syncedItems,
              },
            });
          }
          return false; // stok habis atau melebihi batas stok saat ini
        }

        const nextItems = existing
          ? items.map((i) =>
              Number(i.idVarian || i.idProduk) === targetId
                ? { ...i, kuantitas: targetQty, stokTersedia: maxStok }
                : i
            )
          : [...items, { ...item, idVarian: targetId, stokTersedia: maxStok, kuantitas: qty }];

        set({
          items: nextItems,
          cartsByUser: {
            ...cartsByUser,
            [String(activeUserId)]: nextItems,
          },
        });
        return true;
      },

      kurangiItem: (idVarian: number) => {
        const { activeUserId, cartsByUser, items } = get();
        const targetId = Number(idVarian);
        const existing = items.find((i) => Number(i.idVarian || i.idProduk) === targetId);
        if (!existing) return;

        const nextItems =
          existing.kuantitas > 1
            ? items.map((i) =>
                Number(i.idVarian || i.idProduk) === targetId
                  ? { ...i, kuantitas: i.kuantitas - 1 }
                  : i
              )
            : items.filter((i) => Number(i.idVarian || i.idProduk) !== targetId);

        set({
          items: nextItems,
          ...(activeUserId
            ? {
                cartsByUser: {
                  ...cartsByUser,
                  [String(activeUserId)]: nextItems,
                },
              }
            : {}),
        });
      },

      ubahKuantitas: (idVarian: number, qty: number, maxStokOverride?: number) => {
        const { activeUserId, cartsByUser, items } = get();
        const targetId = Number(idVarian);
        const nextItems =
          qty <= 0
            ? items.filter((i) => Number(i.idVarian || i.idProduk) !== targetId)
            : items.map((i) => {
                if (Number(i.idVarian || i.idProduk) === targetId) {
                  const maxStok = Math.max(
                    0,
                    Number(maxStokOverride !== undefined ? maxStokOverride : i.stokTersedia ?? 0)
                  );
                  if (maxStok <= 0) {
                    return { ...i, stokTersedia: 0 };
                  }
                  const safeQty = Math.min(qty, maxStok);
                  return { ...i, kuantitas: safeQty, stokTersedia: maxStok };
                }
                return i;
              });

        set({
          items: nextItems,
          ...(activeUserId
            ? {
                cartsByUser: {
                  ...cartsByUser,
                  [String(activeUserId)]: nextItems,
                },
              }
            : {}),
        });
      },

      perbaruiStokItem: (stokMap: Record<number, number>) => {
        const { activeUserId, cartsByUser, items } = get();
        let berubah = false;
        const nextItems = items.map((i) => {
          const key = Number(i.idVarian || i.idProduk);
          if (stokMap[key] === undefined) return i;
          const stokBaru = Math.max(0, Number(stokMap[key]));
          if (i.stokTersedia !== stokBaru) {
            berubah = true;
            return { ...i, stokTersedia: stokBaru };
          }
          return i;
        });

        if (!berubah) return;

        set({
          items: nextItems,
          ...(activeUserId
            ? {
                cartsByUser: {
                  ...cartsByUser,
                  [String(activeUserId)]: nextItems,
                },
              }
            : {}),
        });
      },

      hapusItem: (idVarian: number) => {
        const { activeUserId, cartsByUser, items } = get();
        const targetId = Number(idVarian);
        const nextItems = items.filter((i) => Number(i.idVarian || i.idProduk) !== targetId);
        set({
          items: nextItems,
          ...(activeUserId
            ? {
                cartsByUser: {
                  ...cartsByUser,
                  [String(activeUserId)]: nextItems,
                },
              }
            : {}),
        });
      },

      kosongkanKeranjang: () => {
        const { activeUserId, cartsByUser } = get();
        set({
          items: [],
          ...(activeUserId
            ? {
                cartsByUser: {
                  ...cartsByUser,
                  [String(activeUserId)]: [],
                },
              }
            : {}),
        });
      },

      hitungTotal: () => {
        return get().items.reduce((total, item) => total + item.harga * item.kuantitas, 0);
      },

      hitungJumlahItem: () => {
        const { activeUserId, items } = get();
        if (!activeUserId) return 0;
        return items.reduce((total, item) => total + item.kuantitas, 0);
      },
    }),
    {
      name: 'roti_sahabat_cart_storage',
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state && !state.activeUserId) {
          state.setActiveUser(null);
        }
      },
    }
  )
);
