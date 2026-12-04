import { renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { server } from "../../../test/mswServer";
import {
  useAdminCategories,
  useAdminOrders,
  useAdminOrdersSummary,
  useAdminStatusCounts,
  useAdminProducts,
  useAdminSettings,
  useArchiveProduct,
  useAttachOrderPhoto,
  useCreateCategory,
  useCreateProduct,
  useDeleteCategory,
  usePublicSettings,
  useUpdateAdminSettings,
  useUpdateCategory,
  useUpdateOrderStatus,
  useUpdateProduct,
  useUploadFile,
} from "./queries";
import { mockAdminOrders } from "@/lib/mock/fixtures";
import { createTestQueryClient } from "../../../test/utils";

/** Хуки кабинета поверх контракта: запросы и мутации со сбросом кэша */

const BASE = "/api/v1";
// Единственная заявка фикстур в статусе NEW — из неё разрешён переход
const NEW_ORDER_ID = "o-1003";

const CATEGORY_ID = "11111111-1111-4111-8111-111111111111";
const PRODUCT_ID = "aaaaaaaa-aaaa-4aaa-8aaa-000000000001";
// В фикстурах все категории с товарами, поэтому удаляем ту, что без них
const EMPTY_CATEGORY_ID = "44444444-4444-4444-8444-444444444444";

function setup() {
  const client = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

// Загрузка файлов идёт через fetch с FormData — в jsdom его не перехватить,
// поэтому подменяем сам fetch и проверяем обработку ответа хранилища.
function mockFetch(body: unknown) {
  return vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(JSON.stringify(body), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("queries кабинета", () => {
  it("отдаёт страницу заявок кабинета", async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useAdminOrders(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.items.length).toBeGreaterThan(0);
  });

  it("отдаёт фильтр статуса и страницу заявок на сервер", async () => {
    const searches: string[] = [];
    server.use(
      http.get(`${BASE}/admin/orders`, ({ request }) => {
        searches.push(new URL(request.url).search);
        return HttpResponse.json({ items: [], total:  0 });
      }),
    );
    const { wrapper } = setup();
    const { result } = renderHook(
      () => useAdminOrders({ status: "NEW", page:  2 }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    // Контракт: status и page уходят параметрами, страница — с лимитом списка
    expect(searches[0]).toContain("status=NEW");
    expect(searches[0]).toContain("page=2");
    expect(searches[0]).toContain("limit=10");
  });

  it("считает счётчики статусов по total ответа с limit=1", async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useAdminStatusCounts(), { wrapper });

    await waitFor(() =>
      expect(result.current.every((entry) => entry.isSuccess)).toBe(true),
    );
    // В фикстурах по одной заявке на каждый статус
    expect(result.current.map((entry) => entry.data)).toEqual([1,  1,  1,  1,  1,  1]);
  });

  it("счётчик статуса считает по items, если сервер не отдал total", async () => {
    const { wrapper } = setup();
    server.use(
      http.get(`${BASE}/admin/orders`, ({ request }) => {
        const status = new URL(request.url).searchParams.get("status");
        // Ответ без total — контракт его обещает, но полагаться нельзя
        const items = mockAdminOrders.filter((order) => order.status === status);
        return HttpResponse.json({ items });
      }),
    );
    const { result } = renderHook(() => useAdminStatusCounts(), { wrapper });

    await waitFor(() =>
      expect(result.current.every((entry) => entry.isSuccess)).toBe(true),
    );
    // В фикстурах по одной заявке на каждый статус — total не понадобился
    expect(result.current.map((entry) => entry.data)).toEqual([
      1,  1,  1,  1,  1,  1,
    ]);
  });

  it("берёт сводку заявок предельной страницей для KPI и графика", async () => {
    const searches: string[] = [];
    server.use(
      http.get(`${BASE}/admin/orders`, ({ request }) => {
        searches.push(new URL(request.url).search);
        return HttpResponse.json({ items: [], total:  0 });
      }),
    );
    const { wrapper } = setup();
    const { result } = renderHook(() => useAdminOrdersSummary(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(searches[0]).toContain("limit=200");
  });

  it("меняет статус заявки и сбрасывает кэш списка", async () => {
    const { client, wrapper } = setup();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useUpdateOrderStatus(), { wrapper });

    // Заявка из фикстур в статусе NEW — переход в CONFIRMED разрешён контрактом
    await result.current.mutateAsync({ id: NEW_ORDER_ID, status: "CONFIRMED" });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["admin", "orders"] });
  });

  it("отдаёт товары кабинета вместе с черновиками", async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useAdminProducts(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.items.length).toBeGreaterThan(0);
  });

  it("создаёт товар и сбрасывает кэш списка", async () => {
    const { client, wrapper } = setup();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useCreateProduct(), { wrapper });

    await result.current.mutateAsync({
      title: "Торт тестовый",
      pricePerKg: "1800.00",
      media: [{ url: "/mock/cake-1.svg", mediaType: "PHOTO" }],
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["admin", "products"] });
  });

  it("обновляет товар по идентификатору", async () => {
    const { client, wrapper } = setup();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useUpdateProduct(), { wrapper });

    await result.current.mutateAsync({
      id: PRODUCT_ID,
      payload: { title: "Новое название" },
});
expect(invalidate).toHaveBeenCalledWith({ queryKey: ["admin", "products"] });
});


  it("архивирует товар", async () => {
    const { client, wrapper } = setup();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useArchiveProduct(), { wrapper });

    await result.current.mutateAsync(PRODUCT_ID);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["admin", "products"] });
  });

  it("отдаёт категории кабинета", async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useAdminCategories(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(Array.isArray(result.current.data)).toBe(true);
  });

  it("создаёт категорию и сбрасывает кэш", async () => {
    const { client, wrapper } = setup();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useCreateCategory(), { wrapper });

    await result.current.mutateAsync({ title: "Напитки", slug: "drinks" });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["admin", "categories"] });
  });

  it("обновляет категорию по идентификатору", async () => {
    const { client, wrapper } = setup();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useUpdateCategory(), { wrapper });

    await result.current.mutateAsync({
      id: CATEGORY_ID,
      payload: { title: "Торты" },
});
expect(invalidate).toHaveBeenCalledWith({ queryKey: ["admin", "categories"] });
});

  it("удаляет категорию", async () => {
    const { client, wrapper } = setup();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useDeleteCategory(), { wrapper });

    // В фикстурах пустой категории нет — подменяем ответ мока на разрешённый
    server.use(
      http.delete(`${BASE}/admin/categories/:id`, () => new HttpResponse(null, { status: 204 })),
    );

    await result.current.mutateAsync(EMPTY_CATEGORY_ID);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["admin", "categories"] });
  });

  it("отдаёт настройки кабинета", async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useAdminSettings(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeTruthy();
  });

  it("отдаёт публичные настройки витрины", async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => usePublicSettings(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeTruthy();
  });

  it("сохраняет настройки кабинета и сбрасывает кэш", async () => {
    const { client, wrapper } = setup();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useUpdateAdminSettings(), { wrapper });

    await result.current.mutateAsync({ deliveryPrice: "400.00" });
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ["admin", "settings"],
});
});


  it("загружает медиа товара через хранилище", async () => {
    const fetchSpy = mockFetch({
      url: "/mock/cake-2.svg",
      key: "uploads/x",
      mediaType: "PHOTO",
    });
    const { wrapper } = setup();
    const { result } = renderHook(() => useUploadFile(), { wrapper });

    const uploaded = await result.current.mutateAsync(
      new File(["x"], "cake.jpg", { type: "image/jpeg" }),
    );
    expect(uploaded.url).toBe("/mock/cake-2.svg");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("прикрепляет фото к заявке", async () => {
    const fetchSpy = mockFetch({ url: "/mock/order-1.svg" });
    const { wrapper } = setup();
    const { result } = renderHook(() => useAttachOrderPhoto(), { wrapper });

    const attached = await result.current.mutateAsync({
      orderId: "o-1001",
      file: new File(["x"], "cake.jpg", { type: "image/jpeg" }),
});
expect(attached.url).toBe("/mock/order-1.svg");
expect(fetchSpy).toHaveBeenCalledTimes(1);
});
});
