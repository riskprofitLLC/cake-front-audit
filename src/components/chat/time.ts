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

/** День сообщения в московской зоне — для группировки переписки по датам */
export function messageDay(value: IsoDateTime): string {
  return new Intl.DateTimeFormat("ru-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: TIME_ZONE,
  }).format(new Date(value));
}

/** Подпись разделителя дня: сегодня, вчера или дата */
export function formatDayLabel(value: IsoDateTime, now = new Date()): string {
  const date = new Date(value);
  const today = messageDay(now.toISOString());
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const day = messageDay(value);
  if (day === today) return "Сегодня";
  if (day === messageDay(yesterday.toISOString())) return "Вчера";
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    timeZone: TIME_ZONE,
  }).format(date);
}
