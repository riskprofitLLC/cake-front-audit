import { afterEach, describe, expect, it, vi } from "vitest";
import {
  readSavedProductFields,
  saveProductFields,
  type SavedProductFields,
} from "./productFields";

/** Черновики редактора товара в localStorage: чтение, запись и деградация */

const KEY = "cake-admin-product-fields";
const fields: SavedProductFields = {
  description: "Медовик из десяти коржей",
  media: [],
  prepaymentPercent: null,
};

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe("productFields", () => {
  it("без сохранённых значений отдаёт null", () => {
    expect(readSavedProductFields("p1")).toBeNull();
  });

  it("сохраняет и возвращает поля товара", () => {
    saveProductFields("p1", fields);
    expect(readSavedProductFields("p1")).toEqual(fields);
    expect(JSON.parse(localStorage.getItem(KEY) ?? "{}")).toEqual({ p1: fields });
  });

  it("не пишет в хранилище без productId", () => {
    saveProductFields("", fields);
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(readSavedProductFields("")).toBeNull();
  });

  it("битый JSON в хранилище не роняет чтение", () => {
    localStorage.setItem(KEY, "{не json");
    expect(readSavedProductFields("p1")).toBeNull();
  });

  it("недоступное хранилище не роняет запись", () => {
    const setItem = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("quota");
      });
    expect(() => saveProductFields("p1", fields)).not.toThrow();
    setItem.mockRestore();
  });

  it("без window читает как пусто и не пишет ничего", () => {
    vi.stubGlobal("window", undefined);
    expect(readSavedProductFields("p1")).toBeNull();
    expect(() => saveProductFields("p1", fields)).not.toThrow();
    expect(localStorage.getItem(KEY)).toBeNull();
  });
});
