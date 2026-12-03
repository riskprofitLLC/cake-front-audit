import { describe, expect, it } from "vitest";
import { orderSchema } from "./schema";

/** Схема заявки зеркалит CreateOrderDto из API-CONTRACT.md */

const base = {
  customerEmail: "anna@example.com",
  customerName: "Анна",
  phone: "+7 916 555-11-22",
  contactMethod: "PHONE",
  deliveryMethod: "DELIVERY",
  address: "Москва, ул. Тверская, дом",
  desiredDate: "2030-01-10",
  deliverySlot: "12–14",
  consent: true,
} as const;

const parse = (values: Record<string, unknown>) =>
  orderSchema.safeParse({ ...base, ...values });

describe("orderSchema", () => {
  it("принимает корректную заявку с доставкой", () => {
    const result = parse({});
    expect(result.success).toBe(true);
  });

  it.each([
    "+79165551122",
    "+7 916 555-11-22",
    "89165551122",
  ])("принимает телефон %s по паттерну контракта", (phone) => {
    expect(parse({ phone }).success).toBe(true);
  });

  it.each(["12345", "+7", "телефон", "+7 916"])("отклоняет телефон %s", (phone) => {
    const result = parse({ phone });
    expect(result.success).toBe(false);
    expect(JSON.stringify(result.error?.issues)).toMatch(/Телефон в формате/);
  });

  it("требует адрес только при доставке курьером", () => {
    expect(parse({ address: "" }).success).toBe(false);

    const pickup = parse({ deliveryMethod: "PICKUP", address: "" });
    expect(pickup.success).toBe(true);
    // При самовывозе адрес необязателен и просто игнорируется
    expect(pickup.success && "address" in pickup.data ? pickup.data.address : "").toBe("");
  });

  it("ограничивает длину имени, надписи и комментария", () => {
    expect(parse({ customerName: "А" }).success).toBe(false);
    expect(parse({ customerName: "А".repeat(101) }).success).toBe(false);
    expect(parse({ inscription: "Б".repeat(101) }).success).toBe(false);
    expect(parse({ comment: "В".repeat(1001) }).success).toBe(false);
    expect(parse({ inscription: "С днём рождения!" }).success).toBe(true);
  });

  it("требует согласие на обработку данных и интервал доставки", () => {
    expect(parse({ consent: false }).success).toBe(false);
    expect(parse({ deliverySlot: "" }).success).toBe(false);
    expect(parse({ desiredDate: "10.01.2030" }).success).toBe(false);
  });
});
