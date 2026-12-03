"use client";

import { useAuthStore } from "@/store/auth";
import { useHydrated } from "./useHydrated";

/** Сессия покупателя для витрины, корзины и чатов (используют другие треки) */

export interface CustomerAuth {
  token: string | null;
  customer: ReturnType<typeof useAuthStore.getState>["customer"];
  isAuthenticated: boolean;
  hydrated: boolean;
  setSession: (token: string, customer: NonNullable<ReturnType<typeof useAuthStore.getState>["customer"]>) => void;
  logout: () => void;
}

export function useCustomerAuth(): CustomerAuth {  const token = useAuthStore((state) => state.token);
  const customer = useAuthStore((state) => state.customer);
  const setSession = useAuthStore((state) => state.setSession);
  const logout = useAuthStore((state) => state.logout);
  const hydrated = useHydrated();

  return {
    // До гидтрации отдаём пустую сессию, чтобы разметка сервера и клиента совпадала
    token: hydrated ? token : null,
    customer: hydrated ? customer : null,
    isAuthenticated: hydrated && Boolean(token),
    hydrated,
    setSession,
    logout,
  };
}
