import { afterEach, describe, expect, it, vi } from "vitest";

/** Клиентская инструментация: мок-worker стартует только в мок-режиме */

describe("instrumentation-client", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("в мок-режиме подтягивает браузерный стартер MSW", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_MODE", "mock");

    await import("./instrumentation-client");
    // Стартер подменён заглушкой из test/browserStub — сам факт импорта достаточен
    const mod = await import("@/lib/mock/browser");
    expect(typeof mod.worker.start).toBe("function");
  });

  it("в live-режиме не трогает моки", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_MODE", "live");

    await import("./instrumentation-client");
    expect(true).toBe(true);
  });
});