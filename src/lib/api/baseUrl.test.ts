import { afterEach, describe, expect, it, vi } from "vitest";

/** Базовый адрес API: мок-режим same-origin, live — абсолютный, битый URL — запасной */

describe("lib/api/env", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("без заданного адреса берёт разработческий дефолт", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", undefined);
    const env = await import("./env");
    expect(env.API_BASE_URL).toBe("http://localhost:4100/api/v1");
  });

  it("заданный адрес отдаёт как есть", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://cake.example.com/api/v1");
    const env = await import("./env");
    expect(env.API_BASE_URL).toBe("https://cake.example.com/api/v1");
  });
});

describe("resolveBaseUrl в трёх слоях", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("в мок-режиме битый адрес не роняет инстансы", async () => {
    // MSW перехватывает same-origin, поэтому путь из битого URL просто игнорируется
    vi.stubEnv("NEXT_PUBLIC_API_MODE", "mock");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://bad host/api/v1");

    const client = await import("./client");
    const admin = await import("./adminClient");
    expect(client.api.defaults.baseURL).toBe("/api/v1");
    expect(admin.adminApi.defaults.baseURL).toBe("/api/v1");
  });

  it("в live-режиме адрес остаётся абсолютным", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_MODE", "live");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://cake.example.com/api/v1");

    const client = await import("./client");
    const admin = await import("./adminClient");
    expect(client.api.defaults.baseURL).toBe("https://cake.example.com/api/v1");
    expect(admin.adminApi.defaults.baseURL).toBe(
      "https://cake.example.com/api/v1",
    );
  });
});

describe("fetch-слой в live-режиме", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("битый адрес в мок-режиме не роняет resolveBaseUrl", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_MODE", "mock");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://bad host/api/v1");

    const http = await import("./http");
    // Слой поднимается, а запросы уйдут same-origin — MSW их перехватит
    // Запрос уходит same-origin и отбивается моком — главное, что слой поднялся
    await expect(http.publicGet("/probe-base")).rejects.toThrow();
  });

  it("в live-режиме ensureMocks не ждёт моки", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_MODE", "live");
    const http = await import("./http");

    // Запрос сразу уходит в сетевой слой на абсолютный адрес бэкенда:
    // подменяем fetch, чтобы тест не зависел от запущенного бэкенда
    const spy = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new Error("бэкенд недоступен"));

    await expect(http.seoGet("/products/medovik")).rejects.toThrow();
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("адаптер кабинета продавца в live работает напрямую", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_MODE", "live");
    const admin = await import("./adminClient");

    // Адаптер без моков сразу отдаёт запрос сетевому слою
    await expect(admin.adminApi.get("/admin/products")).rejects.toThrow();
  });
});
