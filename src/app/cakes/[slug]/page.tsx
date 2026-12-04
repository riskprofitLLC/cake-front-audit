import type { Metadata } from "next";
import {
  HydrationBoundary,
  QueryClient,
  dehydrate,
} from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { IS_SERVER_MOCK } from "@/lib/api/env";
import type { ProductDetail } from "@/lib/api/types";
import { ProductView } from "./ProductView";
import { ProductJsonLd } from "@/components/seo/ProductJsonLd";

// В мок-режиме на сервере MSW не работает и бэкенда может не быть: читаем те же
// фикстуры, что перехватывает MSW в браузере, иначе запрос уходит в пустоту.
async function fetchDetail(slug: string): Promise<ProductDetail | null> {
  if (IS_SERVER_MOCK) {
    const { mockProductDetails } = await import("@/lib/mock/fixtures");
    return mockProductDetails[slug] ?? null;
  }
  try {
    const { data } = await api.get<ProductDetail>(`/products/${slug}`);
    return data;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchDetail(slug);
  if (!product) {
    return {
      title: "Торт на заказ",
      description: "Торт на заказ из кондитерской.",
    };
  }
  const photo = product.media.find((item) => item.mediaType === "PHOTO")?.url;
  return {
    // Абсолютные OG-ссылки резолвим из того же адреса, что и JSON-LD
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:5273",
    ),
    title: `${product.title} — торт на заказ`,
    description: product.description.slice(0, 160),
    openGraph: {
      title: product.title,
      description: product.description.slice(0, 160),
      ...(photo ? { images: [photo] } : {}),
    },
  };
}

/** Карточка товара витрины (этап F5) */
export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // Серверная предзагрузка: название, цена и описание попадают в SSR-HTML.
  // Ключ кэша совпадает с useProduct из components/catalog/queries.ts
  const queryClient = new QueryClient();
  try {
    await queryClient.prefetchQuery({
      queryKey: ["product", slug],
      queryFn: () => fetchDetail(slug),
    });
  } catch {
    // Бэкенд недоступен на сервере — страница покажет загрузку или 404-блок
  }
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      {/* Разметка товара для поисковиков: цена за кг и рейтинг отзывов (F12) */}
      <ProductJsonLd slug={slug} />
      <ProductView key={slug} slug={slug} />
    </HydrationBoundary>
  );
}
