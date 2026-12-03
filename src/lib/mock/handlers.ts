import { http, HttpResponse } from "msw";
import type { AdminProductCard, OrderStatus } from "@/lib/api/types";
import {
  mockAdminChats,
  mockAdminOrders,
  mockAdminReviews,
  mockCategories,
  mockChatMessages,
  mockMyOrders,
  mockProductDetails,
  mockProducts,
  mockSettings,
} from "./fixtures";

/** MSW-handlers на все эндпоинты API-CONTRACT.md v1 */

// Поля товара из контракта POST/PATCH /admin/products
const PRODUCT_FIELDS = new Set([
  "title",
  "slug",
  "description",
  "categoryId",
  "bakingDays",
  "minWeightKg",
  "maxWeightKg",
  "pricePerKg",
  "prepaymentPercent",
  "isPublished",
  "sortOrder",
  "media",
]);

const BASE = "/api/v1";

// Минимальная цена торта за кг по бизнес-правилам контракта
const MIN_PRICE_PER_KG = 500;

// Допустимые переходы статусов заявки из контракта
const ORDER_TRANSITIONS: Record<string, OrderStatus[]> = {
  NEW: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["IN_PROGRESS", "CANCELLED", "DONE"],
  IN_PROGRESS: ["READY", "CANCELLED", "DONE"],
  READY: ["DONE", "CANCELLED"],
  DONE: ["IN_PROGRESS"],
  CANCELLED: ["NEW"],
};

// Настройки витрины из фикстур: цена доставки и общий процент предоплаты
const DELIVERY_PRICE = Number(mockSettings.deliveryPrice);
const DEFAULT_PREPAYMENT_PERCENT = mockSettings.prepaymentDefaultPercentNumber;

// Ответы мока читаются кросс-origin; в live этим занимается бэкенд
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function json(body: object, status = 200) {
  return HttpResponse.json(body, { status, headers: corsHeaders });
}

// Ошибка в envelope-формате NestJS из контракта
function fail(statusCode: number, message: string | string[], error?: string) {
  return json({ statusCode, message, error }, statusCode);
}

function bearer(req: Request): string | null {
  const header = req.headers.get("authorization");
  if (!header) return null;
  const [scheme, token] = header.split(" ");
  return scheme?.toLowerCase() === "bearer" && token ? token : null;
}

// Мок-состояние: выданные токены покупателя и созданные заявки
const customerTokens = new Map<string, string>();
let orderSeq = 1007;
const createdOrders: typeof mockAdminOrders = [];

async function body<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    return {} as T;
  }
}

/** Валидация payload товара по контракту; current — значения до правки */
function validateProductPayload(
  patch: Record<string, unknown>,
  current?: AdminProductCard,
): string[] {
  const errors: string[] = [];
  const text = (key: string): string | undefined => {
    const value = patch[key];
    return value === undefined || value === null ? undefined : String(value);
  };

  if ("title" in patch && !text("title")?.trim()) {
    errors.push("title must not be empty");
  }
  if ("slug" in patch) {
    const slug = text("slug");
    if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      errors.push("slug must be a slug");
    } else if (
      mockProducts.some((p) => p.slug === slug && p.id !== current?.id)
    ) {
      errors.push("slug must be unique");
    }
  }
  if ("categoryId" in patch && !mockCategories.some((c) => c.id === text("categoryId"))) {
    errors.push("categoryId must exist");
  }
  if ("bakingDays" in patch) {
    const days = Number(patch.bakingDays);
    if (!Number.isInteger(days) || days < 1) {
      errors.push("bakingDays must be an integer greater than 0");
    }
  }

  // Границы массы: null снимает ограничение, иначе положительное число
  const weight = (key: string): number | null | undefined => {
    if (!(key in patch)) return undefined;
    const value = patch[key];
    if (value === null || value === "") return null;
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      errors.push(`${key} must be a positive number`);
      return undefined;
    }
    return parsed;
  };
  const minWeightKg = weight("minWeightKg");
  const maxWeightKg = weight("maxWeightKg");
  const minValue = minWeightKg ?? (current ? Number(current.minWeightKg) : undefined);
  const maxValue = maxWeightKg ?? (current ? Number(current.maxWeightKg) : undefined);
  if (
    minValue !== undefined && minValue !== null &&
    maxValue !== undefined && maxValue !== null &&
    minValue > maxValue
  ) {
    errors.push("minWeightKg must not be greater than maxWeightKg");
  }

  if ("pricePerKg" in patch) {
    const price = Number(patch.pricePerKg);
    if (!Number.isFinite(price) || price < MIN_PRICE_PER_KG) {
      errors.push("pricePerKg must not be less than 500");
    }
  }
  if ("prepaymentPercent" in patch && patch.prepaymentPercent !== null) {
    const percent = Number(patch.prepaymentPercent);
    if (!Number.isInteger(percent) || percent < 10 || percent > 100) {
      errors.push("prepaymentPercent must be an integer between 10 and 100");
    }
  }

  return errors;
}

function page<T>(items: T[], page = 1, limit = 12) {
  const start = (page - 1) * limit;
  return { items: items.slice(start, start + limit), total: items.length };
}

export const handlers = [
  // --- Auth продавца (кабинет) ---
  http.post(`${BASE}/auth/login`, async ({ request }) => {
    const { login, password } = await body<{ login?: string; password?: string }>(request);
    if (!login || !password) {
      return fail(400, ["login and password are required"], "Bad Request");
    }
    return json({
      accessToken: `mock-seller-${Date.now()}`,
      user: { id: "seller-1", name: "Пекарня Сладкая жизнь", role: "SELLER" },
    });
  }),

  http.post(`${BASE}/auth/refresh`, () =>
    json({
      accessToken: `mock-seller-${Date.now()}`,
      user: { id: "seller-1", name: "Пекарня Сладкая жизнь", role: "SELLER" },
    }),
  ),

  http.get(`${BASE}/auth/me`, ({ request }) => {
    if (!bearer(request)) return fail(401, "Unauthorized", "Unauthorized");
    return json({ id: "seller-1", name: "Пекарня Сладкая жизнь", role: "SELLER" });
  }),

  http.post(`${BASE}/auth/logout`, () => new HttpResponse(null, { status: 204, headers: corsHeaders })),

  // --- Auth покупателя: код на email, пароль не нужен ---
  http.post(`${BASE}/auth/customer/request-code`, async ({ request }) => {
    const { email } = await body<{ email?: string }>(request);
    if (!email || !email.includes("@")) {
      return fail(400, ["email must be an email"], "Bad Request");
    }
    // Контракт: 202 всегда, не палим, зарегирован ли email
    return json({ sent: true }, 202);
  }),

  http.post(`${BASE}/auth/customer/verify-code`, async ({ request }) => {
    const { email, code } = await body<{ email?: string; code?: string }>(request);
    if (!email || !code) {
      return fail(400, ["email and code are required"], "Bad Request");
    }
    // Мок принимает любой код из 6 цифр; иначе отдаём 400 для проверки UI-ошибки
    if (!/^\d{6}$/.test(code)) {
      return fail(400, ["Invalid or expired code"], "Bad Request");
    }
    const token = `mock-customer-${btoa(unescape(encodeURIComponent(email)))}`;
    customerTokens.set(token, email);
    return json({
      accessToken: token,
      customer: { id: "cust-1", email, name: null, phone: null },
    });
  }),

  http.get(`${BASE}/auth/customer/me`, ({ request }) => {
    const email = customerTokens.get(bearer(request) ?? "");
    if (!email) return fail(401, "Unauthorized", "Unauthorized");
    return json({ id: "cust-1", email, name: null, phone: null });
  }),

  http.patch(`${BASE}/auth/customer/me`, async ({ request }) => {
    const email = customerTokens.get(bearer(request) ?? "");
    if (!email) return fail(401, "Unauthorized", "Unauthorized");
    const patch = await body<{ name?: string; phone?: string }>(request);
    return json({ id: "cust-1", email, name: patch.name ?? null, phone: patch.phone ?? null });
  }),

  // --- Публичный каталог ---
  http.get(`${BASE}/categories`, () => json(mockCategories)),

  http.get(`${BASE}/products`, ({ request }) => {
    const url = new URL(request.url);
    const categorySlug = url.searchParams.get("categorySlug") ?? undefined;
    const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
    const sort = url.searchParams.get("sort") ?? "newest";
    const pageNum = Number(url.searchParams.get("page") ?? "1");
    const limitNum = Number(url.searchParams.get("limit") ?? "12");
    // Контракт: публичный каталог отдаёт только опубликованные и неархивные товары
    let items = mockProducts.filter((p) => p.isPublished && !p.archived);
    if (categorySlug) items = items.filter((p) => p.category.slug === categorySlug);
    if (q) {
      items = items.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          (mockProductDetails[p.slug]?.description ?? "").toLowerCase().includes(q),
      );
    }
    const byPrice = (a: typeof items[number], b: typeof items[number]) =>
      Number(a.pricePerKg) - Number(b.pricePerKg);
    if (sort === "priceAsc") items = [...items].sort(byPrice);
    if (sort === "priceDesc") items = [...items].sort((a, b) => byPrice(b, a));
    return json(page(items, pageNum, limitNum));
  }),

  http.get(`${BASE}/products/:slug`, ({ params }) => {
    const slug = String(params.slug);
    const card = mockProducts.find((p) => p.slug === slug);
    // Контракт: 404 и для несуществующего, и для снятого с публикации товара
    if (!card || !card.isPublished || card.archived) {
      return fail(404, "Product not found", "Not Found");
    }
    const detail = mockProductDetails[slug];
    if (!detail) return fail(404, "Product not found", "Not Found");
    return json(detail);
  }),

  // --- Настройки витрины ---
  http.get(`${BASE}/settings/public`, () =>
    json({
      deliveryPrice: mockSettings.deliveryPrice,
      prepaymentDefaultPercent: mockSettings.prepaymentDefaultPercent,
      pickupAddress: mockSettings.pickupAddress,
      deliverySlots: mockSettings.deliverySlots,
    }),
  ),

  // --- Заявка без регистрации ---
  http.post(`${BASE}/orders`, async ({ request }) => {
    const dto = await body<Record<string, unknown>>(request);
    const items = Array.isArray(dto.items) ? dto.items : [];
    if (!dto.customerEmail || !dto.customerName || !dto.phone) {
      return fail(400, ["customerEmail, customerName and phone are required"], "Bad Request");
    }
    if (items.length === 0) return fail(400, ["items must not be empty"], "Bad Request");
    if (dto.deliveryMethod === "DELIVERY" && !dto.address) {
      return fail(400, ["address is required for DELIVERY"], "Bad Request");
    }
    // Строки заявки: цена по прайсу товара и его процент предоплаты
    // (свой у товара, иначе общий из настроек — по контракту)
    const lines = items.map((item) => {
      const product = mockProducts.find((p) => p.id === (item as { productId?: string }).productId);
      const weight = Number((item as { weightKg?: string }).weightKg ?? 0);
      const pricePerKg = product ? Number(product.pricePerKg) : 0;
      const lineTotal = pricePerKg * weight;
      return {
        productTitle: product?.title ?? "Торт",
        weight,
        pricePerKg,
        lineTotal,
        prepaymentPercent:
          product?.effectivePrepaymentPercent ?? DEFAULT_PREPAYMENT_PERCENT,
      };
    });
    const cakesTotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    // Предоплата по контракту: Σ round(lineTotal × item%) только от тортов
    const prepaymentAmount = lines.reduce(
      (sum, line) => sum + Math.round(line.lineTotal * line.prepaymentPercent) / 100,
      0,
    );
    const deliveryPrice = dto.deliveryMethod === "DELIVERY" ? DELIVERY_PRICE : 0;
    const total = cakesTotal + deliveryPrice;
    const number = orderSeq++;
    createdOrders.push({
      id: `o-${number}`,
      number,
      customerName: String(dto.customerName),
      phone: String(dto.phone),
      contactMethod: (dto.contactMethod as "PHONE") ?? "PHONE",
      deliveryMethod: (dto.deliveryMethod as "PICKUP") ?? "PICKUP",
      address: (dto.address as string | null) ?? null,
      desiredDate: String(dto.desiredDate ?? ""),
      deliverySlot: String(dto.deliverySlot ?? ""),
      inscription: (dto.inscription as string | null) ?? null,
      comment: (dto.comment as string | null) ?? null,
      status: "NEW",
      totalPrice: total.toFixed(2),
      deliveryPrice: deliveryPrice.toFixed(2),
      prepaymentAmount: prepaymentAmount.toFixed(2),
      createdAt: new Date().toISOString(),
      items: lines.map((line) => ({
        productTitle: line.productTitle,
        weightKg: line.weight.toFixed(2),
        pricePerKg: line.pricePerKg.toFixed(2),
        lineTotal: line.lineTotal.toFixed(2),
        prepaymentPercent: line.prepaymentPercent,
      })),
    });
    return json(
      {
        id: `o-${number}`,
        number,
        totalPrice: total.toFixed(2),
        deliveryPrice: deliveryPrice.toFixed(2),
        prepaymentAmount: prepaymentAmount.toFixed(2),
      },
      201,
    );
  }),

  // --- Заявки покупателя (кабинет) ---
  http.get(`${BASE}/orders/my`, ({ request }) => {
    if (!customerTokens.has(bearer(request) ?? "")) {
      return fail(401, "Unauthorized", "Unauthorized");
    }
    const url = new URL(request.url);
    const pageNum = Number(url.searchParams.get("page") ?? "1");
    const limitNum = Number(url.searchParams.get("limit") ?? "12");
    return json(page(mockMyOrders, pageNum, limitNum));
  }),

  http.get(`${BASE}/orders/my/:id`, ({ request, params }) => {
    if (!customerTokens.has(bearer(request) ?? "")) {
      return fail(401, "Unauthorized", "Unauthorized");
    }
    const order = mockMyOrders.find((o) => o.id === params.id);
    if (!order) return fail(404, "Order not found", "Not Found");
    return json(order);
  }),

  http.post(`${BASE}/orders/my/:id/cancel`, ({ request, params }) => {
    if (!customerTokens.has(bearer(request) ?? "")) {
      return fail(401, "Unauthorized", "Unauthorized");
    }
    const order = mockMyOrders.find((o) => o.id === params.id);
    if (!order) return fail(404, "Order not found", "Not Found");
    if (order.status === "DONE" || order.status === "CANCELLED") {
      return fail(409, "Order cannot be cancelled", "Conflict");
    }
    // Из ранних статусов отменяем сразу, из поздних — запрос продавцу (202)
    if (order.status === "NEW" || order.status === "CONFIRMED") {
      order.status = "CANCELLED";
      return json(order);
    }
    order.cancelRequested = true;
    return json({ ...order, cancelRequested: true }, 202);
  }),

  http.post(`${BASE}/orders/my/:id/repeat`, ({ request, params }) => {
    if (!customerTokens.has(bearer(request) ?? "")) {
      return fail(401, "Unauthorized", "Unauthorized");
    }
    const order = mockMyOrders.find((o) => o.id === params.id);
    if (!order) return fail(404, "Order not found", "Not Found");
    return json({
      items: (order.items ?? []).map((item) => ({
        productId: item.productId,
        weightKg: item.weightKg,
      })),
    });
  }),

  // --- Отзывы покупателя ---
  http.post(`${BASE}/reviews`, async ({ request }) => {
    if (!customerTokens.has(bearer(request) ?? "")) {
      return fail(401, "Unauthorized", "Unauthorized");
    }
    const dto = await body<{ orderId?: string; rating?: number; text?: string }>(request);
    if (!dto.orderId || !dto.rating || !dto.text) {
      return fail(400, ["orderId, rating and text are required"], "Bad Request");
    }
    return json(
      {
        id: `rev-${Date.now()}`,
        orderId: dto.orderId,
        rating: dto.rating,
        text: dto.text,
        status: "PENDING",
        createdAt: new Date().toISOString(),
      },
      201,
    );
  }),

  // --- Переписка покупателя ---
  http.get(`${BASE}/chats/my/messages`, ({ request }) => {
    if (!customerTokens.has(bearer(request) ?? "")) {
      return fail(401, "Unauthorized", "Unauthorized");
    }
    return json(mockChatMessages);
  }),

  http.post(`${BASE}/chats/my/messages`, async ({ request }) => {
    if (!customerTokens.has(bearer(request) ?? "")) {
      return fail(401, "Unauthorized", "Unauthorized");
    }
    const dto = await body<{ text?: string }>(request);
    if (!dto.text || dto.text.length > 2000) {
      return fail(400, ["text must be 1..2000 characters"], "Bad Request");
    }
    const message = {
      id: `msg-${Date.now()}`,
      author: "CUSTOMER" as const,
      text: dto.text,
      createdAt: new Date().toISOString(),
    };
    mockChatMessages.push(message);
    return json(message, 201);
  }),

  // --- Кабинет продавца: настройки ---
  http.get(`${BASE}/admin/settings`, () =>
    json({
      deliveryPrice: mockSettings.deliveryPrice,
      prepaymentDefaultPercent: mockSettings.prepaymentDefaultPercent,
      pickupAddress: mockSettings.pickupAddress,
    }),
  ),

  http.patch(`${BASE}/admin/settings`, async ({ request }) => {
    const patch = await body<Record<string, unknown>>(request);
    return json({
      deliveryPrice: String(patch.deliveryPrice ?? "300.00"),
      prepaymentDefaultPercent: String(patch.prepaymentDefaultPercent ?? "50"),
      pickupAddress: String(
        patch.pickupAddress ??
          "Москва, ул. Пекарская, 7 (пункт самовывоза, ежедневно 9:00–20:00)",
      ),
    });
  }),

  // --- Кабинет продавца: товары ---
  http.get(`${BASE}/admin/products`, ({ request }) => {
    const url = new URL(request.url);
    const pageNum = Number(url.searchParams.get("page") ?? "1");
    const limitNum = Number(url.searchParams.get("limit") ?? "12");
    // Кабинет видит и черновики, и архив — флаги публикации отдаём как есть
    return json(page(mockProducts, pageNum, limitNum));
  }),

  http.post(`${BASE}/admin/products`, async ({ request }) => {
    const dto = await body<Record<string, unknown>>(request);
    const errors = validateProductPayload(dto);
    if (errors.length > 0) return fail(400, errors, "Bad Request");
    const category =
      mockCategories.find((c) => c.id === dto.categoryId) ?? mockCategories[0];
    const created: AdminProductCard = {
      id: `p-${Date.now()}`,
      slug: String(dto.slug ?? `product-${Date.now()}`),
      title: String(dto.title ?? "Новый торт"),
      category: { id: category.id, slug: category.slug, title: category.title },
      coverUrl: null,
      pricePerKg: String(dto.pricePerKg ?? "0"),
      minWeightKg: (dto.minWeightKg as string | null) ?? null,
      maxWeightKg: (dto.maxWeightKg as string | null) ?? null,
      bakingDays: Number(dto.bakingDays ?? 1),
      effectivePrepaymentPercent:
        dto.prepaymentPercent === null || dto.prepaymentPercent === undefined
          ? DEFAULT_PREPAYMENT_PERCENT
          : Number(dto.prepaymentPercent),
      isPublished: Boolean(dto.isPublished),
      archived: false,
    };
    mockProducts.push(created);
    return json(created, 201);
  }),

  http.patch(`${BASE}/admin/products/:id`, async ({ request, params }) => {
    const product = mockProducts.find((p) => p.id === params.id);
    if (!product) return fail(404, "Product not found", "Not Found");
    const patch = await body<Record<string, unknown>>(request);
    const errors = validateProductPayload(patch, product);
    if (errors.length > 0) return fail(400, errors, "Bad Request");
    // Правки только по полям контракта: служебные поля товара не трогаем
    for (const key of Object.keys(patch)) {
      if (!PRODUCT_FIELDS.has(key)) continue;
      (product as unknown as Record<string, unknown>)[key] = patch[key];
    }
    return json(product);
  }),

  http.delete(`${BASE}/admin/products/:id`, ({ params }) => {
    const product = mockProducts.find((p) => p.id === params.id);
    if (!product) return fail(404, "Product not found", "Not Found");
    // Мягкое удаление: archived=true
    Object.assign(product, { archived: true, isPublished: false });
    return new HttpResponse(null, { status: 204, headers: corsHeaders });
  }),

  // --- Кабинет продавца: категории ---
  http.get(`${BASE}/admin/categories`, () => json(mockCategories)),

  http.post(`${BASE}/admin/categories`, async ({ request }) => {
    const dto = await body<{ title?: string; slug?: string; sortOrder?: number }>(request);
    if (!dto.title) return fail(400, ["title is required"], "Bad Request");
    const created = {
      id: `c-${Date.now()}`,
      slug: dto.slug ?? `category-${Date.now()}`,
      title: dto.title,
      sortOrder: dto.sortOrder ?? mockCategories.length + 1,
    };
    mockCategories.push(created);
    return json(created, 201);
  }),

  http.patch(`${BASE}/admin/categories/:id`, async ({ request, params }) => {
    const category = mockCategories.find((c) => c.id === params.id);
    if (!category) return fail(404, "Category not found", "Not Found");
    Object.assign(category, await body<Record<string, unknown>>(request));
    return json(category);
  }),

  http.delete(`${BASE}/admin/categories/:id`, ({ params }) => {
    const index = mockCategories.findIndex((c) => c.id === params.id);
    if (index === -1) return fail(404, "Category not found", "Not Found");
    // Удаление блокируется, если в категории есть товары (409 по контракту)
    const hasProducts = mockProducts.some(
      (p) => p.category.id === mockCategories[index].id,
    );
    if (hasProducts) {
      return fail(409, "Category has products", "Conflict");
    }
    mockCategories.splice(index, 1);
    return new HttpResponse(null, { status: 204, headers: corsHeaders });
  }),

  // --- Загрузка медиа (мок не хранит файлы, отдаёт публичный URL) ---
  http.post(`${BASE}/admin/uploads`, async ({ request }) => {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return fail(400, ["file is required"], "Bad Request");
    const isVideo = file.type.startsWith("video/");
    return json(
      {
        url: `/mock/cake-${(Math.abs(file.size) % 6) + 1}.svg`,
        key: `uploads/${Date.now()}-${file.name}`,
        mediaType: isVideo ? "VIDEO" : "PHOTO",
        width: 800,
        height: 600,
      },
      201,
    );
  }),

  // --- Кабинет продавца: заявки ---
  http.get(`${BASE}/admin/orders`, ({ request }) => {
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const pageNum = Number(url.searchParams.get("page") ?? "1");
    const limitNum = Number(url.searchParams.get("limit") ?? "12");
    const all = [...createdOrders, ...mockAdminOrders];
    const items = status ? all.filter((o) => o.status === status) : all;
    return json(page(items, pageNum, limitNum));
  }),

  http.patch(`${BASE}/admin/orders/:id`, async ({ request, params }) => {
    const all = [...createdOrders, ...mockAdminOrders];
    const order = all.find((o) => o.id === params.id);
    if (!order) return fail(404, "Order not found", "Not Found");
    const patch = await body<{ status?: string }>(request);
    const next = patch.status;
    if (next !== undefined) {
      // Контракт: сервер — единственный авторитет переходов, недопустимый — 400
      const allowed = ORDER_TRANSITIONS[order.status];
      if (!allowed || !allowed.includes(next as OrderStatus)) {
        return fail(400, [`status ${next} is not allowed from ${order.status}`], "Bad Request");
      }
      order.status = next as typeof order.status;
    }
    return json(order);
  }),

  http.post(`${BASE}/admin/orders/:id/photos`, async ({ request, params }) => {
    const order = mockAdminOrders.find((o) => o.id === params.id);
    if (!order) return fail(404, "Order not found", "Not Found");
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return fail(400, ["file is required"], "Bad Request");
    return json({ url: `/mock/cake-${(Math.abs(file.size) % 6) + 1}.svg` }, 201);
  }),

  // --- Кабинет продавца: отзывы ---
  http.get(`${BASE}/admin/reviews`, ({ request }) => {
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const items = status
      ? mockAdminReviews.filter((r) => r.status === status)
      : mockAdminReviews;
    return json(page(items, 1, 20));
  }),

  http.patch(`${BASE}/admin/reviews/:id`, async ({ request, params }) => {
    const review = mockAdminReviews.find((r) => r.id === params.id);
    if (!review) return fail(404, "Review not found", "Not Found");
    const patch = await body<{ status?: "APPROVED" | "REJECTED" }>(request);
    if (patch.status) review.status = patch.status;
    return json(review);
  }),

  // --- Кабинет продавца: переписка ---
  http.get(`${BASE}/admin/chats`, () => json(mockAdminChats)),

  http.get(`${BASE}/admin/chats/:dialogId/messages`, ({ params }) => {
    if (params.dialogId !== "d-1") return fail(404, "Dialog not found", "Not Found");
    return json(mockChatMessages);
  }),

  http.post(`${BASE}/admin/chats/:dialogId/messages`, async ({ request, params }) => {
    if (params.dialogId !== "d-1") return fail(404, "Dialog not found", "Not Found");
    const dto = await body<{ text?: string }>(request);
    if (!dto.text || dto.text.length > 2000) {
      return fail(400, ["text must be 1..2000 characters"], "Bad Request");
    }
    const message = {
      id: `msg-${Date.now()}`,
      author: "SELLER" as const,
      text: dto.text,
      createdAt: new Date().toISOString(),
    };
    mockChatMessages.push(message);
    return json(message, 201);
  }),

  // Preflight для кросс-origin запросов мока
  http.options(`${BASE}/:path*`, () =>
    new HttpResponse(null, { status: 204, headers: corsHeaders }),
  ),

  // Всё остальное по /api/v1 в мок-режиме — явный 404 конверта
  http.all(`${BASE}/:path*`, () => fail(404, "Route not found", "Not Found")),
];
