import { describe, expect, it } from "vitest";
import { server } from "./server";

/** Серверные моки для SSR и route handlers */

describe("lib/mock/server", () => {
  it("поднимает MSW на фикстурах проекта", () => {
    // Создание инстанса проверяем на месте: listen/close/resetHandlers на месте
    expect(typeof server.listen).toBe("function");
    expect(typeof server.close).toBe("function");
    expect(typeof server.resetHandlers).toBe("function");
  });
});