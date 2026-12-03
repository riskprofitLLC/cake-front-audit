import type { IsoDateTime } from "@/lib/api/types";

const TIME_ZONE = "Europe/Moscow";

/** Время сообщения в московской зоне (контракт: все даты — Europe/Moscow) */
export function formatMessageTime(value: IsoDateTime): string {
  return new Intl.DateTimeFormat("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  }).format(new Date(value));
}

/** Дата и время последнего сообщения диалога в списке продавца */
export function formatDialogTime(value: IsoDateTime | null): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  }).format(new Date(value));
}