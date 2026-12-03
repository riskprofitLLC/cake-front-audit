import { describe, expect, it } from "vitest";
import { formatMoney, formatPricePerKg, toNumber } from "./money";

/** Деньги контракта приходят строкой — проверяем безопасное приведение */

describe("money", () => {
  it("приводит строки контракта к числу и молча гасит мусор", () => {
    expect(toNumber("2500.00")).toBe(2500);
    expect(toNumber(null)).toBe(0);
    expect(toNumber(undefined)).toBe(0);
    expect(toNumber("не число")).toBe(0);
  });

  it("форматирует суммы и цену за кг без копеек у целых", () => {
    // Intl разделяет разряды неразрывным пробелом
    const nbsp = /\u00a0/;
expect(formatMoney("2500.00")).toMatch(nbsp);
expect(formatMoney("2500.00")).toMatch(/2.*500.*₽/);
expect(formatMoney(2500.5)).toMatch(/2.*500,5/);
expect(formatPricePerKg("2200.00")).toMatch(/\/кг$/);
});
});
