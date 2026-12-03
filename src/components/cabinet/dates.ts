import type { IsoDate, IsoDateTime } from "@/lib/api/types";

const TIME_ZONE = "Europe/Moscow";

/** Календарная дата заявки (YYYY-MM-DD) в московской зоне */
export function formatOrderDate(value?: IsoDate | IsoDateTime | null): string {
  if (!value) return "—";
  const date = new Date(value.length <= 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TIME_ZONE,
  }).format(date);
}

/** Дата и время создания заявки в московской зоне */
export function formatOrderDateTime(value?: IsoDateTime | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  }).format(date);
}