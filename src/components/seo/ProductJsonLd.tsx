import { Suspense } from "react";
import type { ProductDetail } from "@/lib/api/types";
import { IS_SERVER_MOCK } from "@/lib/api/env";
import { seoGet } from "@/lib/api/http";
import { JsonLd } from "./JsonLd";
import { SITE_NAME, absoluteUrl } from "./site";

/** Карточка товара из публичного API для разметки; отказ гасится до null */
export async function fetchProduct(slug: string): Promise<ProductDetail | null> {
  // На сервере в мок-режиме MSW не работает: берём те же фикстуры, что и в браузере
  if (IS_SERVER_MOCK) {
    const { mockProductDetails } = await import("@/lib/mock/fixtures");
    return mockProductDetails[slug] ?? null;
  }
  try {
    // Без await отказ промиса вылетает мимо catch и роняет страницу товара (HTTP 500)
    return await seoGet<ProductDetail>(`/products/${slug}`);
  } catch {
    // Товар снят с публикации или бэкенд недоступен — разметки не будет
    return null;
  }
}

/** Product с ценой за килограмм и средним рейтингом одобренных отзывов */
export function buildProductData(
  product: ProductDetail,
): Record<string, unknown> {
  const url = absoluteUrl(`/cakes/${product.slug}`);
  // Адреса фото в разметке абсолютные — как logo у Organization
  const photos = product.media
    .filter((item) => item.mediaType === "PHOTO")
    .map((item) => absoluteUrl(item.url));
  const reviews = product.reviews ?? [];
  const rating =
    reviews.length > 0
      ? Math.round(
          (reviews.reduce((sum, review) => sum + review.rating, 0) /
            reviews.length) *
            10,
        ) / 10
      : null;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: product.title,
    description: product.description,
    category: product.category.title,
    ...(photos.length > 0 ? { image: photos } : {}),
    brand: { "@type": "Brand", name: SITE_NAME },
    offers: {
      "@type": "Offer",
      url,
      price: product.pricePerKg,
      priceCurrency: "RUB",
      availability: "https://schema.org/InStock",
      // Прайс витрины — за килограмм, поэтому уточняем единицу цены
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: product.pricePerKg,
        priceCurrency: "RUB",
        unitCode: "KGM",
        valueAddedTaxIncluded: false,
      },
    },
    ...(rating !== null
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: rating,
            reviewCount: reviews.length,
          },
        }
      : {}),
  };
}

/** Загрузка товара и сборка тега script; ошибки гасятся внутри fetchProduct */
async function ProductJsonLdAsync({ slug }: { slug: string }) {
  const product = await fetchProduct(slug);
  if (!product) return null;
  return <JsonLd data={buildProductData(product)} />;
}

/** Разметка товара для карточки /cakes/[slug] по слагу; отсутствие данных не роняет страницу */
export function ProductJsonLd({ slug }: { slug?: string }) {
  if (!slug) return null;
  return (
    <Suspense fallback={null}>
      <ProductJsonLdAsync slug={slug} />
    </Suspense>
  );
}
