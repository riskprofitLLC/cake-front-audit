"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { SellerUser } from "@/lib/api/types";
import { useHydrated } from "@/hooks/useHydrated";

/** Сессия продавца: токен и пользователь, переживают перезагрузку страницы */

export interface SellerAuthState {
  token: string | null;
  user: SellerUser | null;
  setSession: (token: string, user: SellerUser) => void;
  logout: () => void;
}

export const useSellerAuthStore = create<SellerAuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setSession: (token, user) => set({ token, user }),
      logout: () => set({ token: null, user: null }),
    }),
    {
      name: "cake-seller-auth",
      storage:
        typeof window === "undefined"
          ? undefined
          : createJSONStorage(() => localStorage),
    },
  ),
);

/** Сессия продавца для кабинета; до гидтратации отдаём пустую сессию */
export function useSellerAuth() {
  const token = useSellerAuthStore((state) => state.token);
  const user = useSellerAuthStore((state) => state.user);
  const setSession = useSellerAuthStore((state) => state.setSession);
  const logout = useSellerAuthStore((state) => state.logout);
  const hydrated = useHydrated();

  return {
    token: hydrated ? token : null,
    user: hydrated ? user : null,
    isAuthenticated: hydrated && Boolean(token),
    hydrated,
    setSession,
    logout,
  };
}
