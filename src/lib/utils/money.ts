import type { Money } from "@/lib/api/types";

/** Деньги из контракта приходят строкой — приводим к числу безопасно */
export function toNumber(value: Money | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const parsed = typeof value === "number" ? value : Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** "2500.00" → "2 500 ₽" */
export function formatMoney(value: Money | number | null | undefined): string {
  const amount = toNumber(value);
  return `${new Intl.NumberFormat("ru-RU", {
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount)} ₽`;
}

/** Цена за кг: "2500.00" → "2 500 ₽/кг" */
export function formatPricePerKg(value: Money | number | null | undefined): string {
  return `${formatMoney(value)}/кг`;
}