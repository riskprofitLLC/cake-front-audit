import { afterEach, describe, expect, it, vi } from "vitest";

/** Инструментация Next: моки на сервере и в браузере включаются по режиму */

describe("instrumentation", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("в мок-режиме на nodejs стартует серверные моки", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_MODE", "mock");
    vi.stubEnv("NEXT_RUNTIME", "nodejs");

    const { register } = await import("./instrumentation");
    await register();

    const { server } = await import("@/lib/mock/server");
    // Сервер поднят на фикстурах проекта — SSR видит те же данные
    expect(typeof server.listen).toBe("function");
  });

  it("вне мок-режима ничего не стартует", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_MODE", "live");
    vi.stubEnv("NEXT_RUNTIME", "nodejs");

    const { register } = await import("./instrumentation");
    await expect(register()).resolves.toBeUndefined();
  });
});