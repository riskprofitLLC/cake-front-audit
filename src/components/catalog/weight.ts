/** Стартовая масса торта: минимум товара, иначе типовые 2 кг */

import type { ProductCard, ProductDetail } from "@/lib/api/types";

const DEFAULT_WEIGHT_KG = 2;
const WEIGHT_STEP = 0.5;

/** Округление до шага 0.5 кг без накопления погрешности float */
export function roundWeight(value: number): number {
  return Math.round(value / WEIGHT_STEP) * WEIGHT_STEP;
}

/** Масса, с которой открывается карточка товара или позиция корзины */
export function defaultWeightKg(
  product: Pick<ProductCard, "minWeightKg" | "maxWeightKg"> | ProductDetail,
): number {
  const min = product.minWeightKg ? Number(product.minWeightKg) : undefined;
  const max = product.maxWeightKg ? Number(product.maxWeightKg) : undefined;
  return roundWeight(min ?? max ?? DEFAULT_WEIGHT_KG);
}