"use client";

import axios, {
  type AxiosAdapter,
  type AxiosError,
  type AxiosResponse,
} from "axios";
import { API_BASE_URL, IS_MOCK } from "@/lib/api/env";
import { useSellerAuthStore } from "@/store/sellerAuth";

/** Единый слой lib/api: инстанс кабинета продавца (токен продавца, не покупателя) */

// В мок-режиме запросы same-origin — MSW перехватывает их без CORS
function resolveBaseUrl(): string {
  if (!IS_MOCK || typeof window === "undefined") return API_BASE_URL;
  try {
    return new URL(API_BASE_URL).pathname.replace(/\/$/, "") || "/api/v1";
  } catch {
    return "/api/v1";
  }
}

export const adminApi = axios.create({
  baseURL: resolveBaseUrl(),
  headers: { "Content-Type": "application/json" },
});

adminApi.interceptors.request.use((config) => {
  const token = useSellerAuthStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// В интерсепторе нет роутера React, поэтому уводим на вход полной перезагрузкой
function adminLoginPath(): string {
  return "/admin/login";
}

function logoutToLogin(): void {
  useSellerAuthStore.getState().logout();
  if (typeof window !== "undefined") {
    window.location.assign(adminLoginPath());
  }
}

let refreshInFlight: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  try {
    const { data } = await axios.post<{ accessToken: string }>(
      `${API_BASE_URL}/auth/refresh`,
      undefined,
      { withCredentials: true },
    );
    if (data?.accessToken) {
      useSellerAuthStore.setState({ token: data.accessToken });
      return data.accessToken;
    }
  } catch {
    // не удалось обновить — сессию закроем
  }
  return null;
}

adminApi.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as
      (typeof error.config & { _retried?: boolean }) | undefined;
    const status = error.response?.status;
    const isAuthCall = config?.url?.includes("/auth/");

    // Просроченный токен: один refresh по cookie и один ретрай, затем выход
    if (status === 401 && config && !config._retried && !isAuthCall) {
      config._retried = true;
      refreshInFlight ??= refreshAccessToken();
      const token = await refreshInFlight;
      refreshInFlight = null;
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        return adminApi.request(config);
      }
      logoutToLogin();
    }
    return Promise.reject(error);
  },
);

// Абсолютный адрес: относительный URL не резолвится вне контекста документа
// (fetch в тестах и воркерах требует полный путь)
function absoluteUrl(path: string): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost";
  return new URL(resolveBaseUrl() + path, origin).toString();
}

// Мультипарт отправляем через fetch: браузер сам проставит boundary,
// а axios с нашим дефолтным Content-Type ломает тело.
export async function postForm<T>(url: string, form: FormData): Promise<T> {
  const token = useSellerAuthStore.getState().token;
  const response = await fetch(absoluteUrl(url), {
    method: "POST",
    body: form,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    credentials: "include",
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw {
      response: { status: response.status, data },
      message: "upload failed",
    };
  }
  return (await response.json()) as T;
}

// В мок-режиме каждый запрос ждёт готовности MSW-worker
let mocksReady: Promise<void> | null = null;

function ensureMocks(): Promise<void> {
  if (!mocksReady) {
    mocksReady = import("@/lib/mock/browser").then((mod) => mod.mocksReady);
  }
  return mocksReady;
}

// Дефолтный адаптер axios — массив имён, поэтому резолвим его явно
const baseAdapter: AxiosAdapter = axios.getAdapter(["xhr", "fetch"]);

adminApi.defaults.adapter = async (config): Promise<AxiosResponse> => {
  if (!IS_MOCK || typeof window === "undefined" || !baseAdapter) {
    return baseAdapter
      ? baseAdapter(config)
      : Promise.reject(new Error("no adapter"));
  }
  await ensureMocks();
  return baseAdapter(config);
};
