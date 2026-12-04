"use client";

import {
  keepPreviousData,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { adminApi, postForm } from "@/lib/api/adminClient";
import type {
  AdminOrderItem,
  AdminProductCard,
  AdminSettings,
  Category,
  MediaType,
  OrderStatus,
  Page,
  PublicSettings,
  UploadResponse,
} from "@/lib/api/types";
import { ORDER_STATUSES } from "./statusMeta";

/** Хуки кабинета продавца поверх контракта /admin (F7–F10) */

// Контракт отдаёт status/page/limit, поэтому список заявок фильтруется и
// листается на сервере. Поиска в контракте нет — при активном запросе
// забираем страницу побольше и фильтруем уже её (см. SEARCH_SCAN_LIMIT).
export const ORDERS_PAGE_SIZE = 10;
export const SEARCH_SCAN_LIMIT = 100;
// Сводка KPI и графику нужны все заявки окна: агрегатов контракт не отдаёт,
// поэтому берём ограниченную страницу и честно подписываем её границу.
export const ORDERS_SUMMARY_LIMIT = 200;

export interface AdminOrdersParams {
  /** Фильтр статуса контракта; без него сервер отдаёт все заявки */
  status?: OrderStatus;
  /** Номер страницы; без него запрос идёт как «окно для поиска» */
  page?: number;
}

export function useAdminOrders(params?: AdminOrdersParams) {
  const status = params?.status;
  const page = params?.page;
  return useQuery({
    queryKey: ["admin", "orders", { status: status ?? null, page: page ?? null }],
    queryFn: async () => {
      const { data } = await adminApi.get<Page<AdminOrderItem>>(
        "/admin/orders",
        {
          params: {
            ...(status ? { status } : {}),
            ...(page ? { page } : {}),
            limit: page ? ORDERS_PAGE_SIZE : SEARCH_SCAN_LIMIT,
          },
        },
      );
      return data;
    },
    // Переключение таба и листание не должны мигать скелетоном
    placeholderData: keepPreviousData,
  });
}

/** Сводка для KPI-карточек и мини-графика: одна страница предельного размера */
export function useAdminOrdersSummary() {
  return useQuery({
    queryKey: ["admin", "orders", "summary"],
    queryFn: async () => {
      const { data } = await adminApi.get<Page<AdminOrderItem>>(
        "/admin/orders",
        { params: { limit: ORDERS_SUMMARY_LIMIT } },
      );
      return data;
    },
    placeholderData: keepPreviousData,
  });
}

/** Точные счётчики по статусам: total у ответа с limit=1 (нужно при >200 заявках) */
export function useAdminStatusCounts(enabled = true) {
  return useQueries({
    queries: ORDER_STATUSES.map((status) => ({
      queryKey: ["admin", "orders", "count", status],
      queryFn: async () => {
        const { data } = await adminApi.get<Page<AdminOrderItem>>(
          "/admin/orders",
          { params: { status, limit: 1 } },
        );
        return data.total ?? data.items.length;
      },
      enabled,
    })),
  });
}

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: OrderStatus }) => {
      const { data } = await adminApi.patch<AdminOrderItem>(
        `/admin/orders/${id}`,
        {
          status,
        },
      );
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
    },
  });
}

export function useUploadFile() {
  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return postForm<UploadResponse>("/admin/uploads", form);
    },
  });
}

export function useAttachOrderPhoto() {
  return useMutation({
    mutationFn: async ({ orderId, file }: { orderId: string; file: File }) => {
      const form = new FormData();
      form.append("file", file);
      return postForm<{ url: string }>(`/admin/orders/${orderId}/photos`, form);
    },
  });
}

// Контракт товаров не отдаёт поиск и фильтры — страница каталога грузит одну
// страницу предельного размера и фильтрует её на клиенте (вопрос оператору).
export const ADMIN_PRODUCTS_LIMIT = 200;

export function useAdminProducts() {
  return useQuery({
    queryKey: ["admin", "products"],
    queryFn: async () => {
      const { data } = await adminApi.get<Page<AdminProductCard>>(
        "/admin/products",
        {
          params: { page: 1, limit: ADMIN_PRODUCTS_LIMIT, includeUnpublished: true },
        },
      );
      return data;
    },
  });
}

// Медиа в payload передаём полным списком без служебных полей
export interface MediaInput {
  url: string;
  mediaType: MediaType;
}

export interface ProductPayload {
  title?: string;
  slug?: string;
  description?: string;
  categoryId?: string;
  bakingDays?: number;
  minWeightKg?: string | null;
  maxWeightKg?: string | null;
  pricePerKg?: string;
  prepaymentPercent?: number | null;
  isPublished?: boolean;
  sortOrder?: number;
}

export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: ProductPayload & { media?: MediaInput[] }) => {
      const { data } = await adminApi.post<AdminProductCard>(
        "/admin/products",
        payload,
      );
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    },
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: ProductPayload & { media?: MediaInput[] };
    }) => {
      const { data } = await adminApi.patch<AdminProductCard>(
        `/admin/products/${id}`,
        payload,
      );
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    },
  });
}

export function useArchiveProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await adminApi.delete(`/admin/products/${id}`);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    },
  });
}

export function useAdminCategories() {
  return useQuery({
    queryKey: ["admin", "categories"],
    queryFn: async () => {
      const { data } = await adminApi.get<Category[]>("/admin/categories");
      return data;
    },
  });
}

export interface CategoryPayload {
  title?: string;
  slug?: string;
  sortOrder?: number;
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CategoryPayload) => {
      const { data } = await adminApi.post<Category>(
        "/admin/categories",
        payload,
      );
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
    },
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: CategoryPayload;
    }) => {
      const { data } = await adminApi.patch<Category>(
        `/admin/categories/${id}`,
        payload,
      );
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
    },
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await adminApi.delete(`/admin/categories/${id}`);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
    },
  });
}

export function useAdminSettings() {
  return useQuery({
    queryKey: ["admin", "settings"],
    queryFn: async () => {
      const { data } = await adminApi.get<AdminSettings>("/admin/settings");
      return data;
    },
  });
}

// Контракт отдаёт интервалы доставки только в публичных настройках.
// Ключ кэша общий с app/order/queries.ts — один и тот же запрос на страницу
export function usePublicSettings() {
  return useQuery({
    queryKey: ["settings", "public"],
    queryFn: async () => {
      const { data } = await adminApi.get<PublicSettings>("/settings/public");
      return data;
    },
  });
}

export function useUpdateAdminSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    // Интервалы доставки контракт принимает в PATCH, хотя и не отдаёт в GET;
    // процент предоплаты уходит int по контракту, хотя в ответе приходит строкой
    mutationFn: async (
      payload: Partial<Omit<AdminSettings, "prepaymentDefaultPercent">> & {
        prepaymentDefaultPercent?: number;
        deliverySlots?: string[];
      },
    ) => {
      const { data } = await adminApi.patch<AdminSettings>(
        "/admin/settings",
        payload,
      );
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "settings"] });
    },
  });
}
