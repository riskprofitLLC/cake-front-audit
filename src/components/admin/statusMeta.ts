import type {
  ContactMethod,
  DeliveryMethod,
  OrderStatus,
} from "@/lib/api/types";

/** Подписи статусов заявок и таблица допустимых переходов из контракта */

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  NEW: "Новая",
  CONFIRMED: "Подтверждена",
  IN_PROGRESS: "В работе",
  READY: "Готова",
  DONE: "Выполнена",
  CANCELLED: "Отменена",
};

export const ORDER_STATUSES: OrderStatus[] = [
  "NEW",
  "CONFIRMED",
  "IN_PROGRESS",
  "READY",
  "DONE",
  "CANCELLED",
];

// UI дублирует таблицу переходов, чтобы скрыть недоступные варианты;
// сервер остаётся авторитетом и отвечает 400 на недопустимый переход.
export const STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  NEW: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["IN_PROGRESS", "CANCELLED", "DONE"],
  IN_PROGRESS: ["READY", "CANCELLED", "DONE"],
  READY: ["DONE", "CANCELLED"],
  DONE: ["IN_PROGRESS"],
  CANCELLED: ["NEW"],
};

export const CONTACT_METHOD_LABELS: Record<ContactMethod, string> = {
  PHONE: "Телефон",
  TELEGRAM: "Telegram",
  WHATSAPP: "WhatsApp",
};

export const DELIVERY_METHOD_LABELS: Record<DeliveryMethod, string> = {
  DELIVERY: "Доставка",
  PICKUP: "Самовывоз",
};
