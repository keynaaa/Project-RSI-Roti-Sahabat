import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { UserSession } from '@/types';
import { useCartStore } from './useCartStore';

const DURASI_SESI_MS = 24 * 60 * 60 * 1000;

function getTanggalHariIniWib(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function isSesiKedaluwarsa(loginAt: number | null, loginDate: string | null): boolean {
  if (!loginAt || !loginDate) return true;
  if (Date.now() - loginAt > DURASI_SESI_MS) return true;
  if (loginDate !== getTanggalHariIniWib()) return true;
  return false;
}

interface AuthState {
  user: UserSession | null;
  token: string | null;
  loginAt: number | null;
  loginDate: string | null;
  hasHydrated: boolean;
  setHasHydrated: (state: boolean) => void;
  setAuth: (user: UserSession, token: string) => void;
  clearAuth: () => void;
  syncFromStorage: () => void;
  cekValiditasSesi: () => boolean;
}

function normalisasiRoleClient(rawPeran?: string): 'Owner' | 'Staff' | 'Customer' {
  const lower = (rawPeran || '').toLowerCase();
  if (lower.includes('super') || lower.includes('owner')) return 'Owner';
  if (lower.includes('customer') || lower.includes('pelanggan')) return 'Customer';
  return 'Staff';
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      loginAt: null,
      loginDate: null,
      hasHydrated: false,

      setHasHydrated: (hasHydrated: boolean) => set({ hasHydrated }),

      setAuth: (user, token) => {
        const roleClean = normalisasiRoleClient(user.peran);

        const normalizedUser: UserSession = {
          ...user,
          peran: roleClean,
        };

        const now = Date.now();
        const today = getTanggalHariIniWib();

        if (typeof window !== 'undefined') {
          localStorage.setItem('token_auth', token);
        }
        useCartStore.getState().setActiveUser(normalizedUser.id);
        set({
          user: normalizedUser,
          token,
          loginAt: now,
          loginDate: today,
          hasHydrated: true,
        });
      },

      clearAuth: () => {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('token_auth');
        }
        useCartStore.getState().setActiveUser(null);
        set({ user: null, token: null, loginAt: null, loginDate: null });
      },

      syncFromStorage: () => {
        if (typeof window === 'undefined') return;
        const raw = localStorage.getItem('roti_sahabat_auth_session');
        const tokenAuth = localStorage.getItem('token_auth');

        if (!raw || !tokenAuth) {
          const cur = get();
          if (cur.user !== null || cur.token !== null) {
            useCartStore.getState().setActiveUser(null);
            set({ user: null, token: null, loginAt: null, loginDate: null, hasHydrated: true });
          }
          return;
        }

        try {
          const parsed = JSON.parse(raw);
          const st = parsed?.state;
          if (!st?.user || isSesiKedaluwarsa(st.loginAt ?? null, st.loginDate ?? null)) {
            get().clearAuth();
            return;
          }

          const nextUser: UserSession = {
            ...st.user,
            peran: normalisasiRoleClient(st.user.peran),
          };
          const nextToken = st.token || tokenAuth;
          const cur = get();

          if (
            cur.user?.id !== nextUser.id ||
            cur.user?.peran !== nextUser.peran ||
            cur.token !== nextToken
          ) {
            useCartStore.getState().setActiveUser(nextUser.id);
            set({
              user: nextUser,
              token: nextToken,
              loginAt: st.loginAt ?? Date.now(),
              loginDate: st.loginDate ?? getTanggalHariIniWib(),
              hasHydrated: true,
            });
          }
        } catch {
          // Abaikan JSON rusak
        }
      },

      cekValiditasSesi: () => {
        const { user, loginAt, loginDate, clearAuth } = get();
        if (!user) return false;
        if (isSesiKedaluwarsa(loginAt, loginDate)) {
          clearAuth();
          return false;
        }
        return true;
      },
    }),
    {
      name: 'roti_sahabat_auth_session',
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state?.user) {
          if (isSesiKedaluwarsa(state.loginAt, state.loginDate)) {
            state.clearAuth();
          } else {
            useCartStore.getState().setActiveUser(state.user.id);
          }
        } else {
          useCartStore.getState().setActiveUser(null);
        }
        state?.setHasHydrated(true);
      },
    }
  )
);
