import { API_BASE_URL, IS_MOCK } from "@/lib/api/env";
import type { ApiErrorBody } from "@/lib/api/types";
import { useAuthStore } from "@/store/auth";

// Единый fetch-слой фронта: публичные запросы витрины и серверные SEO-маршруты.
function resolveBaseUrl(): string {
  if (!IS_MOCK || typeof window === "undefined") return API_BASE_URL;
  try {
    return new URL(API_BASE_URL).pathname.replace(/\/$/, "") || "/api/v1";
  } catch {
    return "/api/v1";
  }
}

// В мок-режиме каждый запрос ждёт готовности MSW-worker
async function ensureMocks(): Promise<void> {
  if (!IS_MOCK || typeof window === "undefined") return;
  const mod = await import("@/lib/mock/browser");
  await mod.mocksReady;
}

type QueryParams = Record<string, string | number | boolean | undefined>;

interface RequestOptions {
  method?: string;
  body?: unknown;
  params?: QueryParams;
}

/** Ошибка с формой ответа контракта для маппинга по полям формы */
export interface HttpError extends Error {
  response?: { status: number; data: ApiErrorBody | null };
}

function buildUrl(path: string, params?: QueryParams): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost";
  const url = new URL(resolveBaseUrl() + path, origin);
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
  }
  return url.toString();
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  await ensureMocks();

  const response = await fetch(buildUrl(path, options.params), {
    method: options.method ?? "GET",
    headers:
      options.body === undefined
        ? { Accept: "application/json" }
        : { Accept: "application/json", "Content-Type": "application/json" },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    const error = new Error(`Запрос ${path} завершился ошибкой ${response.status}`) as HttpError;
    error.response = { status: response.status, data };
    throw error;
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/** GET к публичному API витрины */
export function publicGet<T>(
  path: string,
  params?: QueryParams,
): Promise<T> {
  return request<T>(path, { params });
}

/** POST к публичному API витрины (создание заявки) */
export function publicPost<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, { method: "POST", body });
}

/** GET к публичному API из серверных SEO-маршрутов */
export function seoGet<T>(
  path: string,
  params?: Record<string, string | number>,
): Promise<T> {
  return request<T>(path, { params });
}

// ---- Кабинет покупателя: тот же слой, но с токеном из стора и cookie ----

/** Ошибка в форме ответа контракта — совместима с getApiErrorMessage */
export interface CabinetHttpError extends Error {
  response?: { status: number; data: ApiErrorBody | null };
}

export interface CabinetResponse<T> {
  status: number;
  data: T;
}

async function authedRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; params?: QueryParams } = {},
): Promise<CabinetResponse<T>> {
  await ensureMocks();
  const token = useAuthStore.getState().token;

  const response = await fetch(buildUrl(path, options.params), {
    method: options.method ?? "GET",
    headers: {
      Accept: "application/json",
      ...(options.body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    credentials: "include",
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    const error = new Error(
      `Запрос ${path} завершился ошибкой ${response.status}`,
    ) as CabinetHttpError;
    error.response = { status: response.status, data };
    throw error;
  }
  if (response.status ===  204) return { status:  204, data: undefined as T };
  return { status: response.status, data: (await response.json()) as T };
}

/** GET кабинета покупателя с токеном из стора */
export function cabinetGet<T>(
  path: string,
  params?: QueryParams,
): Promise<CabinetResponse<T>> {
  return authedRequest<T>(path, { params });
}

/** POST кабинета покупателя (отмена, повтор заявки, отзыв) */
export function cabinetPost<T>(path: string, body?: unknown): Promise<CabinetResponse<T>> {
  return authedRequest<T>(path, { method:"POST", body });
}
