import { describe, expect, it } from "vitest";
import { formatDialogTime, formatMessageTime } from "./time";

/** Время переписки всегда московское (контракт: Europe/Moscow) */

describe("время сообщений", () => {
  it("форматирует время сообщения как часы и минуты", () => {
    // 19:25 UTC = 22:25 по Москве
    expect(formatMessageTime("2026-12-01T19:25:00.000Z")).toMatch(/22:25/);
  });

  it("форматирует дату диалога и возвращает прочерк без даты", () => {
    expect(formatDialogTime("2026-12-01T19:25:00.000Z")).toMatch(/1 дек/);
    expect(formatDialogTime(null)).toBe("—");
  });
});
