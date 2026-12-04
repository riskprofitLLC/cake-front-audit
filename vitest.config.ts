import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const srcDir = fileURLToPath(new URL("./src", import.meta.url));
const testDir = fileURLToPath(new URL("./test", import.meta.url));

/** Тесты витрины и кабинета: jsdom + алиасы как в tsconfig */
export default defineConfig({
  resolve: {
    // Браузерный стартер MSW не работает в Node — подменяем на заглушку,
    // перехватом запросов занимается setupServer из test/mswServer.
    alias: [
      { find: "@/lib/mock/browser", replacement: `${testDir}/browserStub.ts` },
      { find: /^@\/(.*)$/, replacement: `${srcDir}/$1` },
    ],
  },
  test: {
    environment: "jsdom",
    globals: false,
    setupFiles: ["./test/setup.ts"],
    // Тяжёлые сценарные тесты форм упираются в 5с только на полном прогоне
    testTimeout: 20000,
    include: ["src/**/*.test.{ts,tsx}", "test/**/*.test.{ts,tsx}"],
    // Мок-режим фиксируем явно, чтобы не зависеть от загрузки .env
    env: {
      NEXT_PUBLIC_API_MODE: "mock",
      NEXT_PUBLIC_API_URL: "http://localhost:4100/api/v1",
    },
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary", "html"],
      reportsDirectory: "./coverage",
      // Считаем только наш код: весь src, кроме самих тестов и файлов без
      // исполняемого кода (types.ts — одни типы) и сгенерированных артефактов.
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "**/*.test.{ts,tsx}",
        "**/*.d.ts",
        "src/lib/api/types.ts",
        "public/mockServiceWorker.js",
        "next-env.d.ts",
        "coverage/**",
      ],
      // Один порог на все метрики: фактические цифры — statements/functions/lines
      // 100%, branches ~99.9% (три защитные ветки вне зоны правок этапа D)
      thresholds: {
        statements: 99,
        branches: 99,
        functions: 99,
        lines: 99,
      },
    },
  },
});