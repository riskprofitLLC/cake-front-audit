import { describe, expect, it } from "vitest";
import { publicGet, publicPost } from "@/lib/api/http";
import { adminApi } from "@/lib/api/adminClient";
import { mockProducts } from "./fixtures";

/** Мок-режим должен повторять правила API-CONTRACT.md, а не поддаваться */

// Медовик (свой процент не задан → общий 50) и «Сладкий стол» (свой 100)
const medovik = mockProducts[0];
const giftSet = mockProducts.find((p) => p.slug === "nabor-sladkij-stol")!;

describe("мок публичного каталога", () => {
  it("не отдаёт черновики и архив в GET /products", async () => {
    const list = await publicGet<{ items: { slug: string }[]; total: number }>(
      "/products?limit=50",
    );
    const slugs = list.items.map((item) => item.slug);

    expect(slugs).not.toContain("bezejnyj-desert");
    expect(list.total).toBe(
      mockProducts.filter((p) => p.isPublished && !p.archived).length,
    );
  });

  it("отдаёт 404 на карточку снятого с публикации товара", async () => {
    await expect(publicGet("/products/bezejnyj-desert")).rejects.toMatchObject({
      response: { status: 404 },
    });
  });
});

describe("мок заявки", () => {
  it("считает предоплату по проценту каждого товара, а не общей половиной", async () => {
    // Медовик 2200 ₽/кг × 2 кг при общем проценте 50 → 2200
    // Набор 3400 ₽/кг × 1 кг при своём проценте 100 → 3400
    const cakesTotal =
      Number(medovik.pricePerKg) * 2 + Number(giftSet.pricePerKg) * 1;
    const expectedPrepayment =
      Math.round(
        Number(medovik.pricePerKg) * 2 * medovik.effectivePrepaymentPercent,
      ) /
        100 +
      Math.round(
        Number(giftSet.pricePerKg) * 1 * giftSet.effectivePrepaymentPercent,
      ) /
        100;

    const order = await publicPost<{
      totalPrice: string;
      prepaymentAmount: string;
    }>("/orders", {
      customerEmail: "anna@example.com",
      customerName: "Анна",
      phone: "+7 916 555-11-22",
      contactMethod: "PHONE",
      deliveryMethod: "PICKUP",
      desiredDate: "2027-01-15",
      deliverySlot: "12–14",
      items: [
        { productId: medovik.id, weightKg: "2.00" },
        { productId: giftSet.id, weightKg: "1.00" },
      ],
    });

    expect(order.totalPrice).toBe(cakesTotal.toFixed(2));
    expect(order.prepaymentAmount).toBe(expectedPrepayment.toFixed(2));
    // Старое поведение — половина от всех тортов — контракту противоречит
    expect(order.prepaymentAmount).not.toBe((cakesTotal * .5).toFixed(2));
  });
});

describe("мок кабинета продавца", () => {
  it("PATCH /admin/products/:id отвечает на цену ниже минимума", async () => {
    await expect(
      adminApi.patch(`/admin/products/${medovik.id}`, { pricePerKg: "499" }),
    ).rejects.toMatchObject({
      response: {
        status: 400,
        data: { message: ["pricePerKg must not be less than 500"] },
      },
    });
  });

  it("PATCH /admin/products/:id не принимает заведомо неверные поля", async () => {
    await expect(
      adminApi.patch(`/admin/products/${medovik.id}`, { slug: "Не Slug!" }),
    ).rejects.toMatchObject({ response: { status: 400 } });

    await expect(
      adminApi.patch(`/admin/products/${medovik.id}`, {
        minWeightKg: "9",
        maxWeightKg: "3",
      }),
    ).rejects.toMatchObject({
      response: {
        status: 400,
        data: { message: ["minWeightKg must not be greater than maxWeightKg"] },
      },
    });
  });

  it("PATCH /admin/orders/:id отвечает 400 на недопустимый переход статуса", async () => {
    // Заявка o-1002 в IN_PROGRESS: разрешены только READY, CANCELLED и DONE
    const allowed = await adminApi.patch("/admin/orders/o-1002", {
      status: "READY",
    });
    expect(allowed.status).toBe(200);

    await expect(
      adminApi.patch("/admin/orders/o-1002", { status: "NEW" }),
    ).rejects.toMatchObject({
      response: {
        status: 400,
        data: { message: [expect.stringContaining("is not allowed")] },
      },
    });
  });
});
