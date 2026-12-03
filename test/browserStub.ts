/** Заглушка браузерного стартера MSW: в Node перехват делает setupServer */

export const worker = {
  start: () => Promise.resolve(),
  stop: () => Promise.resolve(),
};

export const mocksReady: Promise<void> = Promise.resolve();