"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

/** true после монтирования: до этого persist-стор мог ещё не восстановиться */
export function useHydrated(): boolean {
  // Сервер и первый рендер клиента отдают false, поэтому разметка не расходится
  return useSyncExternalStore(emptySubscribe, () => true, () => false);
}