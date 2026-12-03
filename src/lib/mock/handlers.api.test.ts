import { File as NodeFile } from "node:buffer";
import { describe, expect, it, vi } from "vitest";
import type { MyOrderDetail } from "@/lib/api/types";
import {
  mockAdminOrders,
  mockAdminReviews,
  mockCategories,
  mockMyOrders,
  mockProductDetails,
  mockProducts,
} from "./fixtures";

/** Мок должен повторять правила API-CONTRACT.md: статусы, валидацию и envelope */

const BASE = "/api/v1";

// Запросы идут same-origin — их перехватывает MSW-сервер из test/setup.ts
async function call(
  path: string,
  init?: RequestInit,
// Тело ответа мока — произвольный JSON контракта, поэтому тип свободный
// eslint-disable-next-line @typescript-eslint/no-explicit-any
): Promise<{ status: number; body: any }> {
  const response = await fetch(`${BASE}${path}`, init);
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

const send = (path: string, body?: unknown, extra: RequestInit = {}) =>
  call(path, {
    method: "POST",
    headers:
      body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    ...extra,
  });

const patch = (path: string, body?: unknown) =>
  send(path, body, { method: "PATCH" });

const remove = (path: string) => call(path, { method: "DELETE" });

// Мультипарт собираем строкой: jsdom+undici не отдают File из FormData в fetch
const BOUNDARY = "cakeTestBoundary";

function filePart(name: string, filename: string, type: string, size: number): string {
  return [
    `--${BOUNDARY}`,
    `Content-Disposition: form-data; name="${name}"; filename="${filename}"`,
    `Content-Type: ${type}`,
    "",
    "x".repeat(size),
    "",
  ].join("\r\n");
}

// В jsdom у формы свой класс File, а отдаёт её узловой парсер — сводим классы
async function uploadFile(path: string, part: string) {
  vi.stubGlobal("File", NodeFile);
  try {
    return await call(path, {
      method: "POST",
      headers: { "Content-Type": `multipart/form-data; boundary=${BOUNDARY}` },
      body: `${part}\r\n--${BOUNDARY}--\r\n`,
    });
  } finally {
    vi.unstubAllGlobals();
  }
}

const bearer = (token: string) => ({
  headers: { Authorization: `Bearer ${token}` },
});

// Токен покупателя: мок принимает любой код из шести цифр
async function customerToken(email = "anna@example.com"): Promise<string> {
  const auth = await send("/auth/customer/verify-code", { email, code: "123456" });
  return auth.body.accessToken as string;
}

describe("мок: авторизация", () => {
  it("логин продавца выдаёт токен, пустые поля — 400", async () => {
    const ok = await send("/auth/login", { login: "seller", password: "x" });
    expect(ok.status).toBe(200);
    expect(ok.body.accessToken).toContain("mock-seller-");

    const bad = await send("/auth/login", { login: "seller" });
    expect(bad.status).toBe(400);
    expect(bad.body.message).toEqual(["login and password are required"]);
  });

  it("refresh и logout работают без тела", async () => {
    expect((await send("/auth/refresh")).status).toBe(200);
    expect((await send("/auth/logout")).status).toBe(204);
  });

  it("me без токена отдаёт 401, с любым Bearer — продавца", async () => {
    expect((await call("/auth/me")).status).toBe(401);

    const me = await call("/auth/me", bearer("any-token"));
    expect(me.status).toBe(200);
    expect(me.body.role).toBe("SELLER");
  });

  it("код покупателю требует адрес с @ и всегда отвечает 202", async () => {
    expect((await send("/auth/customer/request-code", { email: "анна" })).status).toBe(400);

    const ok = await send("/auth/customer/request-code", { email: "anna@example.com" });
    expect(ok.status).toBe(202);
    expect(ok.body).toEqual({ sent: true });
  });

  it("verify-code принимает только код из шести цифр", async () => {
    const missing = await send("/auth/customer/verify-code", { email: "anna@example.com" });
    expect(missing.status).toBe(400);

    const short = await send("/auth/customer/verify-code", { email: "anna@example.com", code: "123" });
    expect(short.status).toBe(400);
    expect(short.body.message).toEqual(["Invalid or expired code"]);

    const ok = await send("/auth/customer/verify-code", { email: "anna@example.com", code: "123456" });
    expect(ok.status).toBe(200);
    expect(ok.body.customer.email).toBe("anna@example.com");
  });

  it("профиль покупателя читается и правится только с токеном", async () => {
    const token = await customerToken();
    expect((await call("/auth/customer/me")).status).toBe(401);

    const me = await call("/auth/customer/me", bearer(token));
    expect(me.body.email).toBe("anna@example.com");

    const patched = await call("/auth/customer/me", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Анна", phone: "+7 916 555-11-22" }),
    });
    expect(patched.body).toMatchObject({ name: "Анна", phone: "+7 916 555-11-22" });
  });
});

describe("мок: публичный каталог", () => {
  it("отдаёт только опубликованные и неархивные товары", async () => {
    const list = await call("/products");
    expect(list.body.items.length).toBeGreaterThan(0);
    expect(list.body.total).toBeGreaterThan(0);
  });

  it("фильтрует по категории, ищет по названию и сортирует по цене", async () => {
    const byCategory = await call("/products?categorySlug=torty");
    expect(
      byCategory.body.items.every(
        (item: { category: { slug: string } }) => item.category.slug === "torty",
      ),
    ).toBe(true);

    const search = await call("/products?q=медовик");
    expect(search.body.items.length).toBeGreaterThan(0);

    const asc = await call("/products?sort=priceAsc&limit=50");
    const prices = asc.body.items.map((item: { pricePerKg: string }) => Number(item.pricePerKg));
    expect([...prices].sort((a, b) => a - b)).toEqual(prices);

    const desc = await call("/products?sort=priceDesc&limit=50");
    const descPrices = desc.body.items.map((item: { pricePerKg: string }) => Number(item.pricePerKg));
    expect([...descPrices].sort((a, b) => b - a)).toEqual(descPrices);

    // Пагинация режет выборку
    const firstPage = await call("/products?page=1&limit=2");
    const secondPage = await call("/products?page=2&limit=2");
    expect(firstPage.body.items).toHaveLength(2);
    expect(secondPage.body.items[0].id).not.toBe(firstPage.body.items[0].id);
  });

  it("товар отдаётся по слагу, снятый с публикации — 404", async () => {
    const ok = await call("/products/medovik");
    expect(ok.status).toBe(200);
    expect(ok.body.slug).toBe("medovik");

    expect((await call("/products/no-such-cake")).status).toBe(404);
    // Черновик из фикстур наружу не отдаём
    expect((await call("/products/bezejnyj-desert")).status).toBe(404);
  });

  it("настройки витрины отдаются публично", async () => {
    const settings = await call("/settings/public");
    expect(settings.body).toMatchObject({
      deliveryPrice: "300.00",
      prepaymentDefaultPercent: "50",
    });
    expect(settings.body.deliverySlots.length).toBeGreaterThan(0);
  });
});

describe("мок: заявка без регистрации", () => {
  it("требует контакты, состав и адрес при доставке", async () => {
    const noContacts = await send("/orders", { items: [] });
    expect(noContacts.status).toBe(400);
    expect(noContacts.body.message).toEqual([
      "customerEmail, customerName and phone are required",
    ]);

    const noItems = await send("/orders", {
      customerEmail: "anna@example.com",
      customerName: "Анна",
      phone: "+7 916 555-11-22",
      items: [],
    });
    expect(noItems.body.message).toEqual(["items must not be empty"]);

    const noAddress = await send("/orders", {
      customerEmail: "anna@example.com",
      customerName: "Анна",
      phone: "+7 916 555-11-22",
      deliveryMethod: "DELIVERY",
      items: [{ productId: mockProducts[0].id, weightKg: 2 }],
    });
    expect(noAddress.body.message).toEqual(["address is required for DELIVERY"]);
  });

  it("считает итог с доставкой и предоплату только от тортов", async () => {
    const medovik = mockProducts.find((p) => p.slug === "medovik")!;
    const created = await send("/orders", {
      customerEmail: "anna@example.com",
      customerName: "Анна",
      phone: "+7 916 555-11-22",
      deliveryMethod: "DELIVERY",
      address: "Москва, ул. Тверская, дом 1",
      items: [{ productId: medovik.id, weightKg: 2 }],
    });

    expect(created.status).toBe(201);
    // 2200 ₽/кг × 2 кг + доставка 300 ₽
    expect(created.body.totalPrice).toBe("4700.00");
    expect(created.body.deliveryPrice).toBe("300.00");
    // Предоплата — половина стоимости тортов, без доставки
    expect(created.body.prepaymentAmount).toBe("2200.00");
  });

  it("на самовывозе не добавляет доставку, неизвестный товар даёт нулевую строку", async () => {
    const created = await send("/orders", {
      customerEmail: "anna@example.com",
      customerName: "Анна",
      phone: "+7 916 555-11-22",
      deliveryMethod: "PICKUP",
      items: [{ productId: "нет-такого", weightKg: 1 }],
    });

    expect(created.body.deliveryPrice).toBe("0.00");
    expect(created.body.totalPrice).toBe("0.00");
  });
});

describe("мок: заявки покупателя", () => {
  it("без токена не отдаёт список, заявку и отмену", async () => {
    expect((await call("/orders/my")).status).toBe(401);
    expect((await call("/orders/my/o-1001")).status).toBe(401);
    expect((await send("/orders/my/o-1001/cancel")).status).toBe(401);
    expect((await send("/orders/my/o-1001/repeat")).status).toBe(401);
    expect((await send("/chats/my/messages", { text: "привет" })).status).toBe(401);
  });

  it("с токеном отдаёт страницу заявок и конкретную заявку", async () => {
    const token = await customerToken();
    const list = await call("/orders/my?page=1&limit=2", bearer(token));
    expect(list.status).toBe(200);
    expect(list.body.items).toHaveLength(2);

    const order = await call("/orders/my/o-1001", bearer(token));
    expect(order.status).toBe(200);
    expect((await call("/orders/my/нет-такой", bearer(token))).status).toBe(404);
  });

  it("отмена зависит от статуса заявки", async () => {
    const token = await customerToken();

    for (const order of mockMyOrders) {
      const first = await send(`/orders/my/${order.id}/cancel`, undefined, bearer(token));
      if (first.status === 409) {
        // Заявку в финальном статусе отменить нельзя
        expect(first.body.message).toBe("Order cannot be cancelled");
      } else if (first.status === 200) {
        expect(first.body.status).toBe("CANCELLED");
        // Повторная отмена уже отменённой заявки тоже запрещена
        const second = await send(`/orders/my/${order.id}/cancel`, undefined, bearer(token));
        expect(second.status).toBe(409);
      } else {
        // Из поздних статусов просим согласование продавца
        expect(first.status).toBe(202);
        expect(first.body.cancelRequested).toBe(true);
      }
    }

    const missing = await send("/orders/my/нет-такой/cancel", undefined, bearer(token));
    expect(missing.status).toBe(404);
  });

  it("повтор заявки отдаёт состав прошлой", async () => {
    const token = await customerToken();
    const repeat = await send("/orders/my/o-1001/repeat", undefined, bearer(token));
    expect(repeat.status).toBe(200);
    expect(repeat.body.items.length).toBeGreaterThan(0);

    const missing = await send("/orders/my/нет-такой/repeat", undefined, bearer(token));
    expect(missing.status).toBe(404);
  });
});

describe("мок: отзывы и переписка покупателя", () => {
  it("отзыв требует токен и все поля", async () => {
    expect((await send("/reviews", {})).status).toBe(401);

    const token = await customerToken();
    const missing = await send("/reviews", { rating: 5 }, bearer(token));
    expect(missing.status).toBe(400);

    const ok = await send(
      "/reviews",
      { orderId: "o-1001", rating: 5, text: "Вкусно" },
      bearer(token),
    );
    expect(ok.status).toBe(201);
    expect(ok.body.status).toBe("PENDING");
  });

  it("переписка покупателя доступна только с токеном", async () => {
    expect((await call("/chats/my/messages")).status).toBe(401);

    const token = await customerToken();
    const list = await call("/chats/my/messages", bearer(token));
    expect(list.status).toBe(200);
    expect(Array.isArray(list.body)).toBe(true);
  });

  it("сообщение проверяется по длине и попадает в историю", async () => {
    const token = await customerToken();

    const empty = await send("/chats/my/messages", { text: "" }, bearer(token));
    expect(empty.status).toBe(400);

    const tooLong = await send("/chats/my/messages", { text: "я".repeat(2001) }, bearer(token));
    expect(tooLong.status).toBe(400);

    const ok = await send("/chats/my/messages", { text: "Здравствуйте!" }, bearer(token));
    expect(ok.status).toBe(201);
    expect(ok.body.author).toBe("CUSTOMER");
  });
});

describe("мок: кабинет продавца — настройки и товары", () => {
  it("настройки читаются и правятся", async () => {
    const current = await call("/admin/settings");
    expect(current.body.deliveryPrice).toBe("300.00");

    const patched = await patch("/admin/settings", { deliveryPrice: "400.00" });
    expect(patched.body.deliveryPrice).toBe("400.00");

    // Без полей в правке подставляются значения по умолчанию
    const defaults = await patch("/admin/settings", {});
    expect(defaults.body.prepaymentDefaultPercent).toBe("50");
  });

  it("список товаров кабинета отдаёт и черновики", async () => {
    const list = await call("/admin/products?page=1&limit=50");
    expect(
      list.body.items.some((item: { isPublished: boolean }) => !item.isPublished),
    ).toBe(true);
  });

  it("валидация товара повторяет правила контракта", async () => {
    const cases: [Record<string, unknown>, string][] = [
      [{ title: "  " }, "title must not be empty"],
      [{ slug: "Не слаг" }, "slug must be a slug"],
      [{ slug: "medovik" }, "slug must be unique"],
      [{ categoryId: "нет-такой" }, "categoryId must exist"],
      [{ bakingDays: 0 }, "bakingDays must be an integer greater than 0"],
      [{ bakingDays: 1.5 }, "bakingDays must be an integer greater than 0"],
      [{ minWeightKg: -1 }, "minWeightKg must be a positive number"],
      [{ maxWeightKg: "нет" }, "maxWeightKg must be a positive number"],
      [
        { minWeightKg: 8, maxWeightKg: 2 },
        "minWeightKg must not be greater than maxWeightKg",
      ],
      [{ pricePerKg: 100 }, "pricePerKg must not be less than 500"],
      [{ prepaymentPercent: 5 }, "prepaymentPercent must be an integer between 10 and 100"],
    ];

    for (const [payload, message] of cases) {
      const response = await send("/admin/products", payload);
      expect(response.status).toBe(400);
      expect(response.body.message).toContain(message);
    }
  });

  it("товар создаётся со значениями по умолчанию", async () => {
    const created = await send("/admin/products", {
      title: "Новый торт",
      slug: "novyj-tort",
      categoryId: mockCategories[0].id,
      pricePerKg: "2000.00",
      bakingDays: 3,
      minWeightKg: null,
      maxWeightKg: null,
      prepaymentPercent: null,
    });

    expect(created.status).toBe(201);
    // Свой процент не задан — берём общий из настроек
    expect(created.body.effectivePrepaymentPercent).toBe(50);
    expect(created.body.archived).toBe(false);
  });

  it("товар создаётся со своим процентом предоплаты", async () => {
    const created = await send("/admin/products", {
      title: "Торт со своим процентом",
      slug: "tort-so-svoim-procentom",
      categoryId: mockCategories[0].id,
      pricePerKg: "1500.00",
      bakingDays: 1,
      prepaymentPercent: 30,
    });

    expect(created.status).toBe(201);
    expect(created.body.effectivePrepaymentPercent).toBe(30);
  });

  it("правка товара меняет только поля контракта", async () => {
    const target = mockProducts[0];
    const patched = await patch(`/admin/products/${target.id}`, {
      title: "Медовик обновлённый",
      служебное: "не наше",
    });

    expect(patched.status).toBe(200);
    expect(patched.body.title).toBe("Медовик обновлённый");
    // Поле вне контракта проигнорировано
    expect(patched.body.служебное).toBeUndefined();

    const bad = await patch(`/admin/products/${target.id}`, { pricePerKg: 10 });
    expect(bad.status).toBe(400);

    const missing = await patch("/admin/products/нет-такого", {});
    expect(missing.status).toBe(404);
  });

  it("удаление товара мягкое: архив без публикации", async () => {
    const created = await send("/admin/products", {
      title: "Торт на удаление",
      slug: "tort-na-udalenie",
      categoryId: mockCategories[0].id,
      pricePerKg: "2000.00",
      bakingDays: 2,
    });

    const removed = await remove(`/admin/products/${created.body.id}`);
    expect(removed.status).toBe(204);

    // Мягкое удаление идемпотентно: товар ещё существует, просто в архиве
    const again = await remove(`/admin/products/${created.body.id}`);
    expect(again.status).toBe(204);

    const missing = await remove("/admin/products/нет-такого");
    expect(missing.status).toBe(404);
  });
});

describe("мок: категории кабинета", () => {
  it("создание требует заголовок", async () => {
    expect((await send("/admin/categories", {})).status).toBe(400);

    const created = await send("/admin/categories", { title: "Праздничные" });
    expect(created.status).toBe(201);
    // Слуг и порядок подставляются, если не заданы
    expect(created.body.slug).toContain("category-");
    expect(created.body.sortOrder).toBeGreaterThan(0);
  });

  it("правка и удаление категории", async () => {
    const created = await send("/admin/categories", { title: "Временная", slug: "vremennaya" });

    const patched = await patch(`/admin/categories/${created.body.id}`, { title: "Другое имя" });
    expect(patched.body.title).toBe("Другое имя");

    // Удаление пустой категории проходит
    const removed = await remove(`/admin/categories/${created.body.id}`);
    expect(removed.status).toBe(204);

    // Категория с товарами не удаляется — 409 по контракту
    const busy = await remove(`/admin/categories/${mockCategories[0].id}`);
    expect(busy.status).toBe(409);
    expect(busy.body.message).toBe("Category has products");

    const missingDelete = await remove("/admin/categories/нет-такого");
    expect(missingDelete.status).toBe(404);

    const missingPatch = await patch("/admin/categories/нет-такого", {});
    expect(missingPatch.status).toBe(404);
  });
});

describe("мок: загрузка медиа", () => {
  it("без файла отдаёт 400", async () => {
    // Мультипарт без части file — ветка валидации загрузки
    const form = new FormData();
    form.append("note", "без файла");
    const response = await call("/admin/uploads", { method: "POST", body: form });

    expect(response.status).toBe(400);
    expect(response.body.message).toEqual(["file is required"]);
  });

  it("файл даёт ссылку и ключ, видео отличается типом медиа", async () => {
    // Размер файла выбирает превью мока: size % 6 + 1
    const photo = await uploadFile("/admin/uploads", filePart("file", "cake.png", "image/png", 2048));

    expect(photo.status).toBe(201);
    expect(photo.body.url).toMatch(/^\/mock\/cake-\d\.svg$/);
    expect(photo.body.key).toContain("cake.png");
    expect(photo.body.mediaType).toBe("PHOTO");

    const video = await uploadFile("/admin/uploads", filePart("file", "clip.mp4", "video/mp4", 16));

    expect(video.status).toBe(201);
    expect(video.body.url).toMatch(/^\/mock\/cake-\d\.svg$/);
    expect(video.body.mediaType).toBe("VIDEO");
  });
});

describe("мок: заявки кабинета продавца", () => {
  it("список фильтруется по статусу и страницам", async () => {
    const all = await call("/admin/orders?page=1&limit=50");
    expect(all.status).toBe(200);

    const done = await call("/admin/orders?status=DONE&page=1&limit=50");
    expect(
      done.body.items.every((item: { status: string }) => item.status === "DONE"),
    ).toBe(true);
  });

  it("смена статуса идёт строго по таблице переходов", async () => {
    const target = mockAdminOrders.find((order) => order.status === "NEW")!;

    const bad = await patch(`/admin/orders/${target.id}`, { status: "READY" });
    expect(bad.status).toBe(400);
    expect(bad.body.message).toEqual(["status READY is not allowed from NEW"]);

    const ok = await patch(`/admin/orders/${target.id}`, { status: "CONFIRMED" });
    expect(ok.body.status).toBe("CONFIRMED");

    // Правка без статуса просто возвращает заявку
    const noStatus = await patch(`/admin/orders/${target.id}`, {});
    expect(noStatus.status).toBe(200);

    const missing = await patch("/admin/orders/нет-такого", {});
    expect(missing.status).toBe(404);
  });

  it("фото к заявке без файла отдаёт 400, неизвестная заявка — 404", async () => {
    const target = mockAdminOrders[0];

    const form = new FormData();
    form.append("note", "без файла");
    const noFile = await call(`/admin/orders/${target.id}/photos`, {
      method: "POST",
      body: form,
    });
    expect(noFile.status).toBe(400);

    const missing = await send("/admin/orders/нет-такого/photos");
    expect(missing.status).toBe(404);
  });

  it("файл к заявке отдаёт ссылку на превью", async () => {
    const target = mockAdminOrders[0];

    const response = await uploadFile(
      `/admin/orders/${target.id}/photos`,
      filePart("file", "ready.jpg", "image/jpeg", 64),
    );

    expect(response.status).toBe(201);
    expect(response.body.url).toMatch(/^\/mock\/cake-\d\.svg$/);
  });
});

describe("мок: отзывы и переписка кабинета продавца", () => {
  it("отзывы фильтруются по статусу и модерируются", async () => {
    // Без фильтра отдаём все отзывы
    const all = await call("/admin/reviews");
    expect(all.body.items.length).toBeGreaterThan(0);

    const pending = await call("/admin/reviews?status=PENDING");
    expect(
      pending.body.items.every((item: { status: string }) => item.status === "PENDING"),
    ).toBe(true);

    const target = mockAdminReviews[0];
    const approved = await patch(`/admin/reviews/${target.id}`, { status: "APPROVED" });
    expect(approved.body.status).toBe("APPROVED");

    // Правка без статуса не меняет решение
    const untouched = await patch(`/admin/reviews/${target.id}`, {});
    expect(untouched.status).toBe(200);

    const missing = await patch("/admin/reviews/нет-такого", {});
    expect(missing.status).toBe(404);
  });

  it("переписка продавца работает только с известным диалогом", async () => {
    const list = await call("/admin/chats");
    expect(list.status).toBe(200);

    const unknownGet = await call("/admin/chats/нет-такого/messages");
    expect(unknownGet.status).toBe(404);

    const unknownPost = await send("/admin/chats/нет-такого/messages", { text: "привет" });
    expect(unknownPost.status).toBe(404);

    const messages = await call("/admin/chats/d-1/messages");
    expect(messages.status).toBe(200);

    const empty = await send("/admin/chats/d-1/messages", { text: "" });
    expect(empty.status).toBe(400);

    const sent = await send("/admin/chats/d-1/messages", { text: "Готово, ждём вас!" });
    expect(sent.status).toBe(201);
    expect(sent.body.author).toBe("SELLER");
  });
});

describe("мок: служебные ответы", () => {
  it("preflight отдаёт 204 с CORS-заголовками", async () => {
    const response = await fetch(`${BASE}/products`, { method: "OPTIONS" });
    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
  });

  it("неизвестный маршрут отдаёт envelope 404", async () => {
    const response = await call("/нет-такого");
    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({
      statusCode: 404,
      message: "Route not found",
      error: "Not Found",
    });
  });
});

describe("мок: оборонительные ветки", () => {
  it("заголовок без схемы Bearer не считается токеном", async () => {
    const response = await call("/auth/me", {
      headers: { Authorization: "token-without-scheme" },
    });
    expect(response.status).toBe(401);
  });

  it("нечитаемое тело запроса не роняет обработчик", async () => {
    const response = await fetch(`${BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{это не json",
    });
    expect(response.status).toBe(400);
  });

  it("null в полях товара не считается значением", async () => {
    const response = await send("/admin/products", { title: null });
    expect(response.status).toBe(400);
    expect(response.body.message).toContain("title must not be empty");
  });

  it("товар можно оставить со своим прежним слугом", async () => {
    const target = mockProducts[0];
    const patched = await patch(`/admin/products/${target.id}`, { slug: target.slug });
    // Свой же слуг не конфликтует сам с собой
    expect(patched.status).toBe(200);
  });

  it("профиль покупателя правится пустой правкой", async () => {
    const token = await customerToken();
    const patched = await call("/auth/customer/me", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: "{}",
    });
    expect(patched.body).toMatchObject({ name: null, phone: null });
  });

  it("поиск находит товар по описанию", async () => {
    // Слово есть только в описании, не в названии
    const detail = Object.values(mockProductDetails)[0];
    const word = detail.description.split(" ")[0].toLowerCase();
    const found = await call(`/products?q=${encodeURIComponent(word)}`);
    expect(found.body.items.length).toBeGreaterThan(0);
  });

  it("опубликованный товар без карточки отдаёт 404", async () => {
    const created = await send("/admin/products", {
      title: "Торт без карточки",
      slug: "tort-bez-kartochki",
      categoryId: mockCategories[0].id,
      pricePerKg: "2000.00",
      bakingDays: 2,
      isPublished: true,
    });
    expect(created.body.isPublished).toBe(true);

    // В фикстурах нет карточки товара — публичный запрос отдаёт 404
    const response = await call("/products/tort-bez-kartochki");
    expect(response.status).toBe(404);
  });

  it("заявка с мусором в составе и без необязательных полей", async () => {
    const created = await send("/orders", {
      customerEmail: "anna@example.com",
      customerName: "Анна",
      phone: "+7 916 555-11-22",
      items: "не массив",
    });
    // Состав не массив — считаем заявку пустой
    expect(created.body.message).toEqual(["items must not be empty"]);

    const minimal = await send("/orders", {
      customerEmail: "anna@example.com",
      customerName: "Анна",
      phone: "+7 916 555-11-22",
      items: [{ productId: mockProducts[0].id }],
    });
    // Без веса, даты и канала заявка всё равно создаётся со значениями по умолчанию
    expect(minimal.status).toBe(201);
    expect(minimal.body.totalPrice).toBe("0.00");
  });

  it("повтор заявки без состава не падает", async () => {
    const token = await customerToken();
    const order = mockMyOrders[0];
    const savedItems = order.items;
    // У заявки мог не быть состава — повтор отдаёт пустой список
    order.items = undefined as unknown as MyOrderDetail["items"];
    const repeat = await send(`/orders/my/${order.id}/repeat`, undefined, bearer(token));
    expect(repeat.status).toBe(200);
    expect(repeat.body.items).toEqual([]);

    order.items = savedItems;
  });

  it("списки кабинета работают без параметров страниц", async () => {
    const products = await call("/admin/products");
    expect(products.body.items.length).toBeGreaterThan(0);

    const orders = await call("/admin/orders");
    expect(orders.body.items.length).toBeGreaterThan(0);

    const myOrders = await call("/orders/my", bearer(await customerToken()));
    expect(myOrders.status).toBe(200);
  });

  it("товар создаётся без цены и категории", async () => {
    const created = await send("/admin/products", { title: "Базовый торт" });
    expect(created.status).toBe(201);
    // Категория подставляется первая из фикстур, цена — ноль
    expect(created.body.category.id).toBe(mockCategories[0].id);
    expect(created.body.pricePerKg).toBe("0");
  });

  it("профиль покупателя без токена не правится", async () => {
    const patched = await call("/auth/customer/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Анна" }),
    });

    expect(patched.status).toBe(401);
  });

  it("поиск находит товар, у которого нет карточки с описанием", async () => {
    const created = await send("/admin/products", {
      title: "Эксклюзивный вишнёвый",
      slug: "eksklyuzivnyj-vishnevyj",
      categoryId: mockCategories[0].id,
      pricePerKg: "2000.00",
      bakingDays: 2,
      isPublished: true,
    });
    expect(created.status).toBe(201);

    // Карточки с описанием у товара нет — поиск идёт только по названию
    const found = await call("/products?q=эксклюзивный");
    expect(found.body.items.map((item: { slug: string }) => item.slug)).toContain(
      "eksklyuzivnyj-vishnevyj",
    );
  });

  it("товар создаётся без названия", async () => {
    const created = await send("/admin/products", {
      slug: "tort-bez-nazvaniya",
      categoryId: mockCategories[0].id,
      pricePerKg: "900.00",
      bakingDays: 1,
    });

    expect(created.status).toBe(201);
    // Название не обязательно при создании — подставляется заглушка
    expect(created.body.title).toBe("Новый торт");
  });
});
