import { describe, expect, it, vi } from "vitest";

// Сценарий стартера задаём из теста: штатный старт и отказ worker'а
const state = vi.hoisted(() => ({ startFails: false }));

vi.mock("msw/browser", () => ({
  setupWorker: () => ({
    start: () =>
      state.startFails
        ? Promise.reject(new Error("worker не поднялся"))
        : Promise.resolve(),
    stop: () => Promise.resolve(),
  }),
}));

/** Браузерный стартер моков: worker поднимается на фикстурах проекта */

describe("lib/mock/browser", () => {
  it("стартует worker в браузере и резолвит готовность", async () => {
    const mod = await import("./browser");

    expect(typeof mod.worker.start).toBe("function");
    // Промис резолвится, когда worker готов перехватывать запросы
    await expect(mod.mocksReady).resolves.toBeUndefined();
  });

  it("вне браузера готовность резолвится сразу, worker не трогаем", async () => {
    vi.stubGlobal("window", undefined);
    try {
      vi.resetModules();
      const mod = await import("./browser");

      await expect(mod.mocksReady).resolves.toBeUndefined();
    } finally {
      vi.unstubAllGlobals();
      vi.resetModules();
    }
  });

  it("отказ старта worker не роняет модуль, ошибка уходит в консоль", async () => {
    state.startFails = true;
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      vi.resetModules();
      const mod = await import("./browser");

      await expect(mod.mocksReady).resolves.toBeUndefined();
      expect(error).toHaveBeenCalledWith(
        "MSW worker не запустился",
        expect.any(Error),
      );
    } finally {
      error.mockRestore();
      state.startFails = false;
      vi.resetModules();
    }
  });
});