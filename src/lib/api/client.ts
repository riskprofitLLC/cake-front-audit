import axios, { type AxiosError, type AxiosResponse } from "axios";
import { API_BASE_URL, IS_MOCK } from "./env";
import type { ApiErrorBody } from "./types";
import { useAuthStore } from "@/store/auth";

/** Единый axios-инстанс витрины и кабинетов */

// В мок-режиме в браузере запросы делаем same-origin — MSW перехватывает их без CORS.
// На сервере и в live остаётся абсолютный адрес бэкенда.
function resolveBaseUrl(): string {
  if (!IS_MOCK || typeof window === "undefined") return API_BASE_URL;
  try {
    return new URL(API_BASE_URL).pathname.replace(/\/$/, "") || "/api/v1";
  } catch {
    return "/api/v1";
  }
}

export const api = axios.create({
  baseURL: resolveBaseUrl(),
  headers: { "Content-Type": "application/json" },
});

// Под attach Bearer к каждому запросу
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// У покупателя в контракте нет отдельного refresh-эндпоинта: обновляем токен
// общим /auth/refresh, а если не вышло — чистим сессию и уводим на вход.
function loginPath(): string {
  return typeof window !== "undefined" &&
    window.location.pathname.startsWith("/admin")
    ? "/admin/login"
    : "/login";
}

function clearSessionAndRedirect(): void {
  useAuthStore.getState().logout();
  if (typeof window !== "undefined") {
    window.location.assign(loginPath());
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
      useAuthStore.getState().setToken(data.accessToken);
      return data.accessToken;
    }
  } catch {
    // не удалось обновить — сессию закроем
  }
  return null;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as
      (typeof error.config & { _retried?: boolean }) | undefined;
    const status = error.response?.status;
    const isAuthCall = config?.url?.includes("/auth/");

    // 401 на не-auth запросе: один refresh + один ретрай, затем выход
    if (status === 401 && config && !config._retried && !isAuthCall) {
      config._retried = true;
      refreshInFlight ??= refreshAccessToken();
      const token = await refreshInFlight;
      refreshInFlight = null;
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        return api.request(config);
      }
      clearSessionAndRedirect();
    }
    return Promise.reject(error);
  },
);

// В мок-режиме каждый запрос ждёт готовности MSW-worker
let mocksReady: Promise<void> | null = null;

function ensureMocks(): Promise<void> {
  if (!mocksReady) {
    mocksReady = import("@/lib/mock/browser").then((mod) => mod.mocksReady);
  }
  return mocksReady;
}

// axios 1.x отдаёт defaults.adapter массивом имён — рабочий адаптер берём через getAdapter
const baseAdapter = axios.getAdapter(["xhr", "fetch"]);

api.defaults.adapter = async (config): Promise<AxiosResponse> => {
  if (IS_MOCK && typeof window !== "undefined") await ensureMocks();
  return baseAdapter(config);
};

/** Ошибка контракта → понятный русский текст для пользователя */
export function getApiErrorMessage(error: unknown): string {
  const axiosError = error as AxiosError<ApiErrorBody>;
  const data = axiosError?.response?.data;
  if (data?.message) {
    const raw = Array.isArray(data.message)
      ? data.message.join(", ")
      : data.message;
    return translateApiMessage(raw);
  }
  if (axiosError?.code === "ERR_NETWORK") {
    return "Сервер недоступен. Проверьте соединение и попробуйте снова.";
  }
  return "Не удалось выполнить действие. Попробуйте ещё раз.";
}

const translations: [RegExp, string][] = [
  [
    /desiredDate too early/i,
    "Выбранная дата раньше минимального срока изготовления",
  ],
  [/weight/i, "Указан некорректный вес торта"],
  [/address is required/i, "Укажите адрес доставки"],
  [
    /pricePerKg must not be less than 500/i,
    "Цена за кг не может быть ниже 500 ₽",
  ],
  [/Invalid or expired code/i, "Неверный или просроченный код"],
  [/Invalid credentials/i, "Неверный логин или пароль"],
  [/Unauthorized/i, "Требуется вход в личный кабинет"],
];

function translateApiMessage(message: string): string {
  const found = translations.find(([pattern]) => pattern.test(message));
  return found ? found[1] : message;
}
