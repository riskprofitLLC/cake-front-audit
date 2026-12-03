import { z } from "zod";

/** Схема заявки, зеркалящая CreateOrderDto из API-CONTRACT.md */
export const orderSchema = z
  .object({
    customerEmail: z.string().min(1, "Укажите email").email("Некорректный email"),
    customerName: z.string().trim().min(2, "Имя от 2 символов").max(100, "Не более 100 символов"),
    phone: z
      .string()
      .trim()
      .regex(/^\+?\d[\d\s()-]{9,20}$/, "Телефон в формате +7 999 123-45-67"),
    contactMethod: z.enum(["PHONE", "TELEGRAM", "WHATSAPP"]),
    deliveryMethod: z.enum(["DELIVERY", "PICKUP"]),
    address: z.string().trim().max(300, "Не более 300 символов").optional(),
    desiredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Выберите дату получения"),
    deliverySlot: z.string().min(1, "Выберите интервал доставки"),
    inscription: z.string().trim().max(100, "Надпись до 100 символов").optional(),
    comment: z.string().trim().max(1000, "Комментарий до 1000 символов").optional(),
    // Согласие обязательно: refine вместо literal, чтобы тип остался boolean для формы
    consent: z
      .boolean()
      .refine((value) => value === true, "Требуется согласие на обработку данных"),
  })
  .superRefine((value, ctx) => {
    // По контракту адрес обязателен только при доставке курьером
    if (value.deliveryMethod === "DELIVERY" && !value.address?.trim()) {
      ctx.addIssue({ code: "custom", path: ["address"], message: "Укажите адрес доставки" });
    }
  });

export type OrderFormValues = z.infer<typeof orderSchema>;