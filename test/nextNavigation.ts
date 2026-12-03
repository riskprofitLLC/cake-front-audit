import { vi } from "vitest";

/** Слепки next/navigation для тестов: маршруты и параметры запроса */

let currentSearch = new URLSearchParams();
const listeners = new Set<() => void>();

// Навигация меняет адрес, а из адреса компоненты читают фильтры — повторяем это,
// иначе тесты каталога с фильтрами в query не видят изменений.
function applyUrl(url: unknown): void {
  if (typeof url !== "string") return;
  const queryIndex = url.indexOf("?");
  const next = new URLSearchParams(
    queryIndex === -1 ? "" : url.slice(queryIndex + 1),
  );
  // Переход на тот же адрес не меняет параметры — иначе эффекты на
  // searchParams зациклились бы на повторном replace.
  if (next.toString() === currentSearch.toString()) return;
  currentSearch = next;
  for (const listener of listeners) listener();
}

export const routerPush = vi.fn((url: unknown) => applyUrl(url));
export const routerReplace = vi.fn((url: unknown) => applyUrl(url));

/** Подписка на смену адреса — как у настоящего роутера App Router */
export function subscribeNavigation(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Слепок параметров запроса: стабильный между навигациями */
export function searchParamsSnapshot(): URLSearchParams {
  return currentSearch;
}

export function setSearchParams(init?: Record<string, string>): void {
  currentSearch = new URLSearchParams(init ?? {});
}

export function currentSearchParams(): URLSearchParams {
  return currentSearch;
}

export function resetNavigation(): void {
  routerPush.mockClear();
  routerReplace.mockClear();
  setSearchParams();
}