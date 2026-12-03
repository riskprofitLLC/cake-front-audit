"use client";

import type { DraftMedia } from "./MediaUploader";

/** Поля товара, которых нет в списке кабинета: описание, медиа и свой процент */

export interface SavedProductFields {
  description: string;
  media: DraftMedia[];
  /** null — общий процент из настроек; число — свой процент товара */
  prepaymentPercent: number | null;
  sortOrder?: number;
}

const STORAGE_KEY = "cake-admin-product-fields";

function readAll(): Record<string, SavedProductFields> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, SavedProductFields>) : {};
  } catch {
    return {};
  }
}

/** Последние сохранённые значения редактора по товару (черновики и свой процент) */
export function readSavedProductFields(
  productId: string,
): SavedProductFields | null {
  return readAll()[productId] ?? null;
}

/** Запоминаем сохранённые поля, чтобы черновик не терял их при повторном открытии */
export function saveProductFields(
  productId: string,
  fields: SavedProductFields,
): void {
  if (typeof window === "undefined" || !productId) return;
  const all = readAll();
  all[productId] = fields;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // приватный режим браузера — просто не запоминаем
  }
}