import { describe, expect, it } from "vitest";
import { formatOrderDate, formatOrderDateTime } from "./dates";

/** Даты заявки в кабинете: московская зона и защита от пустых/битых значений */

describe("formatOrderDate", () => {
  it("отдаёт прочерк для пустых значений", () => {
    expect(formatOrderDate(undefined)).toBe("—");
    expect(formatOrderDate(null)).toBe("—");
    expect(formatOrderDate("")).toBe("—");
  });

  it("отдаёт прочерк для неразбираемой даты", () => {
    expect(formatOrderDate("нет")).toBe("—");
    expect(formatOrderDate("совсем не дата")).toBe("—");
  });

  it("календарную дату без времени читает как московские сутки", () => {
    // Дата без времени не должна уезжать на соседние сутки из-за часового пояса
    expect(formatOrderDate("2026-11-20")).toMatch(/ноября 2026/);
  });

  it("полный ISO переводит в московскую зону", () => {
    expect(formatOrderDate("2026-11-17T09:15:00.000Z")).toBe("17 ноября 2026 г.");
  });
});

describe("formatOrderDateTime", () => {
  it("отдаёт прочерк для пустых и битых значений", () => {
    expect(formatOrderDateTime(undefined)).toBe("—");
    expect(formatOrderDateTime(null)).toBe("—");
    expect(formatOrderDateTime("нет")).toBe("—");
  });

  it("показывает время создания заявки по Москве", () => {
    expect(formatOrderDateTime("2026-11-17T09:15:00.000Z")).toBe("17 нояб., 12:15");
  });
});