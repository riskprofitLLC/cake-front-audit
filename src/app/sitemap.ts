import type { MetadataRoute } from "next";
import type { CategoryItem, Page, ProductCard } from "@/lib/api/types";
import { IS_MOCK } from "@/lib/api/env";
import { seoGet } from "@/lib/api/http";
// SITE_URL всегда абсолютен: fallback на адрес разработки задан в components/seo/site.ts
import { SITE_URL } from "@/components/seo/site";

// Карточты появляются в каталоге без пересборки, но и не на каждый запрос робота
export const revalidate = 3600;

const PRODUCTS_LIMIT = 100;
const MAX_PAGES = 20;
// Сборка не должна ждать недоступный бэкенд дольше этого срока
const FETCH_TIMEOUT_MS = 5000;

/** Ограничение времени запроса: сборка не падает из-за висящего бэкенда */
async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`Таймаут запроса ${ms} мс`)),
          ms,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Все опубликованные товары витрины постранично */
async function fetchProducts(): Promise<ProductCard[]> {
  const items: ProductCard[] = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const data = await seoGet<Page<ProductCard>>("/products", {
      limit: PRODUCTS_LIMIT,
      page,
    });
    items.push(...data.items);
    if (items.length >= data.total) break;
  }
  return items;
}

/** Категории каталога из публичного API */
async function fetchCategories(): Promise<CategoryItem[]> {
  return seoGet<CategoryItem[]>("/categories");
}

interface CatalogSlice {
  products: ProductCard[];
  categories: CategoryItem[];
}

/** Мок-режим: бэкенда нет вовсе, карта строится по фикстурам MSW */
async function mockCatalog(): Promise<CatalogSlice> {
  const { mockCategories, mockProducts } = await import("@/lib/mock/fixtures");
  return {
    categories: mockCategories.map((category) => ({
      id: category.id,
      slug: category.slug,
      title: category.title,
    })),
    // В индекс попадают только опубликованные и неархивные товары
    products: mockProducts.filter(
      (product) => product.isPublished && !product.archived,
    ),
  };
}

/** Живой бэкенд: таймаут на запрос и деградация до статических разделов */
async function liveCatalog(): Promise<CatalogSlice> {
  const [productsResult, categoriesResult] = await Promise.allSettled([
    withTimeout(fetchProducts(), FETCH_TIMEOUT_MS),
    withTimeout(fetchCategories(), FETCH_TIMEOUT_MS),
  ]);

  if (productsResult.status === "rejected") {
    console.warn(
      "sitemap: товары витрины недоступны, раздел каталога останется статичным",
      productsResult.reason,
    );
  }
  if (categoriesResult.status === "rejected") {
    console.warn(
      "sitemap: категории витрины недоступны",
      categoriesResult.reason,
    );
  }

  return {
    products: productsResult.status === "fulfilled" ? productsResult.value : [],
    categories:
      categoriesResult.status === "fulfilled" ? categoriesResult.value : [],
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products, categories } = IS_MOCK
    ? await mockCatalog()
    : await liveCatalog();

  return [
    {
      url: `${SITE_URL}/`,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/cakes`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    // Ссылки с параметром работают только когда каталог читает categorySlug из URL
    ...categories.map((category) => ({
      url: `${SITE_URL}/cakes?categorySlug=${encodeURIComponent(category.slug)}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...products.map((product) => ({
      url: `${SITE_URL}/cakes/${encodeURIComponent(product.slug)}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
