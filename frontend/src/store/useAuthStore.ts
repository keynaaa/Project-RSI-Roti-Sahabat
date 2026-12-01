import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { UserSession } from '@/types';

interface AuthState {
  user: UserSession | null;
  token: string | null;
  hasHydrated: boolean;
  setHasHydrated: (state: boolean) => void;
  setAuth: (user: UserSession, token: string) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      hasHydrated: false,

      setHasHydrated: (hasHydrated: boolean) => set({ hasHydrated }),

      setAuth: (user, token) => {
        // Normalisasi peran: jika mengandung 'super' atau 'owner' -> 'Owner'
        const roleClean =
          user.peran?.toLowerCase().includes('super') || user.peran?.toLowerCase().includes('owner')
            ? 'Owner'
            : 'Staff';

        const normalizedUser: UserSession = {
          ...user,
          peran: roleClean,
        };

        if (typeof window !== 'undefined') {
          localStorage.setItem('token_auth', token);
        }
        set({ user: normalizedUser, token, hasHydrated: true });
      },

      clearAuth: () => {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('token_auth');
        }
        set({ user: null, token: null });
      },
    }),
    {
      name: 'roti_sahabat_auth_session',
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
