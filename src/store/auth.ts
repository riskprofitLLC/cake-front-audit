import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CustomerProfile } from "@/lib/api/types";

/** Сессия покупателя: токен и профиль, переживают перезагрузку страницы */

export interface CustomerAuthState {
  token: string | null;
  customer: CustomerProfile | null;
  setSession: (token: string, customer: CustomerProfile) => void;
  setToken: (token: string) => void;
  setCustomer: (customer: CustomerProfile) => void;
  logout: () => void;
}

export const useAuthStore = create<CustomerAuthState>()(
  persist(
    (set) => ({
      token: null,
      customer: null,
      setSession: (token, customer) => set({ token, customer }),
      setToken: (token) => set({ token }),
      setCustomer: (customer) => set({ customer }),
      logout: () => set({ token: null, customer: null }),
    }),
    {
      name: "cake-customer-auth",
      storage:
        typeof window === "undefined"
          ? undefined
          : createJSONStorage(() => localStorage),
    },
  ),
);