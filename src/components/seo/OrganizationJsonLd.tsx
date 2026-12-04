import { Suspense } from "react";
import type { PublicSettings } from "@/lib/api/types";
import { IS_SERVER_MOCK } from "@/lib/api/env";
import { seoGet } from "@/lib/api/http";
import { JsonLd } from "./JsonLd";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, absoluteUrl } from "./site";

/** Публичные настройки витрины: адрес самовывоза и условия доставки; отказ гасится до null */
export async function fetchPublicSettings(): Promise<PublicSettings | null> {
  // На сервере в мок-режиме MSW не работает: берём те же фикстуры, что и в браузере
  if (IS_SERVER_MOCK) {
    const { mockSettings } = await import("@/lib/mock/fixtures");
    return mockSettings;
  }
  try {
    // Без await отказ промиса вылетает мимо catch и роняет главную (HTTP 500)
    return await seoGet<PublicSettings>("/settings/public");
  } catch {
    // Бэкенд недоступен — разметка уходит без адреса, страница от этого не ломается
    return null;
  }
}

/** Organization + LocalBusiness с пунктом самовывоза из настроек */
export function buildOrganizationData(
  settings?: PublicSettings | null,
): Record<string, unknown> {
  const pickupAddress = settings?.pickupAddress?.trim();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: SITE_NAME,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        logo: absoluteUrl("/opengraph-image"),
      },
      {
        "@type": "LocalBusiness",
        "@id": `${SITE_URL}/#localbusiness`,
        name: SITE_NAME,
        image: absoluteUrl("/opengraph-image"),
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        priceRange: "₽₽",
        ...(pickupAddress
          ? {
              address: {
                "@type": "PostalAddress",
                streetAddress: pickupAddress,
                addressCountry: "RU",
              },
            }
          : {}),
      },
    ],
  };
}

/** Загрузка настроек и сборка тега script; ошибки гасятся внутри fetchPublicSettings */
async function OrganizationJsonLdAsync() {
  const data = await fetchPublicSettings();
  return <JsonLd data={buildOrganizationData(data)} />;
}

/** Разметка организации для главной; настройки можно передать готовыми */
export function OrganizationJsonLd({
  settings,
}: { settings?: PublicSettings | null } = {}) {
  // Готовые настройки рендерим сразу, иначе грузим их внутри Suspense
  if (settings) return <JsonLd data={buildOrganizationData(settings)} />;
  return (
    <Suspense fallback={null}>
      <OrganizationJsonLdAsync />
    </Suspense>
  );
}
