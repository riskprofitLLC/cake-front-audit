import { describe, expect, it } from "vitest";
import { isUnauthorized } from "./sessionGuard";

/** Распознавание 401 в ответах кабинета: сессию закрываем и уводим на вход */

describe("isUnauthorized", () => {
  it("видит 401 в ошибке fetch-слоя кабинета", () => {
    expect(isUnauthorized({ response: { status: 401, data: null } })).toBe(true);
  });

  it("не путает другие статусы с истёкшей сессией", () => {
    expect(isUnauthorized({ response: { status: 404, data: null } })).toBe(false);
    expect(isUnauthorized({ response: { status: 500, data: null } })).toBe(false);
  });

  it("переживает отсутствие ошибки и чужие объекты", () => {
    expect(isUnauthorized(null)).toBe(false);
    expect(isUnauthorized(undefined)).toBe(false);
    expect(isUnauthorized(new Error("сеть"))).toBe(false);
  });
});