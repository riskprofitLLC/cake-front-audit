"use client";

import { useInfiniteQuery, useQueries, useQuery } from "@tanstack/react-query";
import { publicGet } from "@/lib/api/http";
import type {
  CategoryItem,
  Page,
  ProductCard,
  ProductDetail,
  ProductsQuery,
} from "@/lib/api/types";
import type { CartItem } from "@/store/cart";

export type SortValue = NonNullable<ProductsQuery["sort"]>;

// Шаг массы витрины — он же нижняя граница позиции без данных товара
const WEIGHT_STEP = 0.5;

/** Ключ кэша товара: им же пользуется серверная предзагрузка карточки */
export const productQueryKey = (slug: string) => ["product", slug] as const;

/** Каталог с накоплением страниц: фильтры меняют ключ и сбрасывают набор */
export function useProductsInfinite(params: Omit<ProductsQuery, "page">) {
  return useInfiniteQuery({
    queryKey: ["products", params],
    queryFn: ({ pageParam }) =>
      publicGet<Page<ProductCard>>("/products", { ...params, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((sum, page) => sum + page.items.length, 0);
      return loaded < lastPage.total ? allPages.length + 1 : undefined;
    },
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: () => publicGet<CategoryItem[]>("/categories"),
    staleTime: 5 * 60_000,
  });
}

export function useProduct(slug: string) {
  return useQuery({
    queryKey: productQueryKey(slug),
    queryFn: () => publicGet<ProductDetail>(`/products/${slug}`),
    enabled: Boolean(slug),
    retry: false,
  });
}

/** Товары той же категории для блока «Похожие» */
export function useRelatedProducts(categorySlug?: string) {
  return useQuery({
    queryKey: ["products", "related", categorySlug],
    queryFn: () =>
      publicGet<Page<ProductCard>>("/products", { categorySlug, limit: 4 }),
    enabled: Boolean(categorySlug),
    staleTime: 60_000,
  });
}

/**
 * Данные товаров корзины точечными запросами по слагам.
 * Раньше здесь грузился весь каталог лимитом в 100 товаров ради границ массы
 * и сроков — теперь запрос только под состав корзины.
 */
export function useCartProductIndex(items: CartItem[]) {
  const slugs = Array.from(new Set(items.map((item) => item.slug)));
  const results = useQueries({
    queries: slugs.map((slug) => ({
      queryKey: productQueryKey(slug),
      queryFn: () => publicGet<ProductDetail>(`/products/${slug}`),
      staleTime: 5 * 60_000,
      retry: false,
    })),
  });

  const index: Record<string, ProductDetail> = {};
  for (const result of results) {
    if (result.data) index[result.data.slug] = result.data;
  }
  // Пока данные по позициям не пришли — границы ещё неточны
  const isLoading = results.some((result) => result.isPending);

  return { index, isLoading };
}

/** Границы массы позиции корзины: живые данные товара, иначе снапшот при добавлении */
export function weightBoundsOf(
  item: CartItem,
  product?: ProductCard | ProductDetail,
): { min: number; max?: number } {
  const minRaw = product?.minWeightKg ?? item.minWeightKg ?? null;
  const maxRaw = product?.maxWeightKg ?? item.maxWeightKg ?? null;
  return {
    min: minRaw ? Number(minRaw) : WEIGHT_STEP,
    max: maxRaw ? Number(maxRaw) : undefined,
  };
}

/** Срок изготовления позиции корзины в днях */
export function bakingDaysOf(
  item: CartItem,
  product?: ProductCard | ProductDetail,
): number {
  return product?.bakingDays ?? item.bakingDays ?? 0;
}

/**
 * Процент предоплаты позиции по контракту:
 * свой у товара, иначе общий из настроек витрины.
 */
export function prepaymentPercentOf(
  item: CartItem,
  product: ProductCard | ProductDetail | undefined,
  settingsPercent: number | undefined,
): number {
  return (
    product?.effectivePrepaymentPercent ??
    item.effectivePrepaymentPercent ??
    settingsPercent ??
    0
  );
}
