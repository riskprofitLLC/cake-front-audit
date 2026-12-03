import { describe, expect, it } from "vitest";
import {
  contactMethodLabels,
  deliveryMethodLabels,
  reviewStatusLabels,
} from "./labels";

/** Подписи enum'ов контракта для кабинета покупателя */

describe("labels", () => {
  it("описывает все способы связи контракта", () => {
    expect(contactMethodLabels).toEqual({
      PHONE: "Телефон",
      TELEGRAM: "Telegram",
      WHATSAPP: "WhatsApp",
    });
    expect(Object.keys(contactMethodLabels)).toHaveLength(3);
  });

  it("описывает оба способа получения заявки", () => {
    expect(deliveryMethodLabels).toEqual({
      DELIVERY: "Доставка курьером",
      PICKUP: "Самовывоз",
    });
    expect(Object.keys(deliveryMethodLabels)).toHaveLength(2);
  });

  it("описывает все статусы модерации отзыва", () => {
    expect(reviewStatusLabels).toEqual({
      PENDING: "Отзыв на проверке продавца",
      APPROVED: "Отзыв опубликован на странице торта",
      REJECTED: "Отзыв отклонён продавцом",
    });
    expect(Object.keys(reviewStatusLabels)).toHaveLength(3);
  });
});