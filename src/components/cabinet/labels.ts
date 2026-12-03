import type { ContactMethod, DeliveryMethod, ReviewStatus } from "@/lib/api/types";

/** Человекочитаемые подписи enum'ов контракта для кабинета покупателя */
export const contactMethodLabels: Record<ContactMethod, string> = {
  PHONE: "Телефон",
  TELEGRAM: "Telegram",
  WHATSAPP: "WhatsApp",
};

export const deliveryMethodLabels: Record<DeliveryMethod, string> = {
  DELIVERY: "Доставка курьером",
  PICKUP: "Самовывоз",
};

export const reviewStatusLabels: Record<ReviewStatus, string> = {
  PENDING: "Отзыв на проверке продавца",
  APPROVED: "Отзыв опубликован на странице торта",
  REJECTED: "Отзыв отклонён продавцом",
};