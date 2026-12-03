import { setupWorker } from "msw/browser";
import { handlers } from "./handlers";

/** Мок-режим в браузере: service worker MSW перехватывает запросы к API */

export const worker = setupWorker(...handlers);

/** Резолвится, когда worker готов перехватывать запросы */
export const mocksReady: Promise<void> =
  typeof window === "undefined"
    ? Promise.resolve()
    : worker
        .start({ onUnhandledRequest: "bypass", quiet: true })
        .then(() => undefined)
        .catch((error: unknown) => {
          console.error("MSW worker не запустился", error);
        });