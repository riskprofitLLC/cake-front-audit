import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  OrganizationJsonLd,
  buildOrganizationData,
  fetchPublicSettings,
} from "./OrganizationJsonLd";
import { ProductJsonLd, buildProductData, fetchProduct } from "./ProductJsonLd";
import { mockSettings } from "@/lib/mock/fixtures";
import { SITE_URL } from "./site";
import type { ProductDetail } from "@/lib/api/types";
import { server } from "../../../test/mswServer";
import { render } from "@testing-library/react";

/** JSON-LD разметка: сборка данных и гашение отказов API */

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});


const product: ProductDetail = {
  id: "p1",
  slug: "medovik",
  title: "Медовик классический",
  description: "Медовик с кремом",
  coverUrl: "/mock/cake-1.svg",
  pricePerKg: "2200.00",
  minWeightKg: "2.00",
  maxWeightKg: "8.00",
  bakingDays: 2,
  effectivePrepaymentPercent: 50,
  category: { id: "c1", slug: "torty", title: "Торты" },
  media: [
    { id: "m1", url: "/mock/cake-1.svg", mediaType: "PHOTO", sortOrder: 1 },
    { id: "m2", url: "/mock/cake-video.mp4", mediaType: "VIDEO", sortOrder: 2 },
  ],
  reviews: [
    { id: "r1", rating: 5, text: "Вкусно", customerName: "Анна", createdAt: "2026-11-01T10:00:00.000Z" },
    { id: "r2", rating: 4, text: "Красиво", customerName: "Ольга", createdAt: "2026-11-02T10:00:00.000Z" },
  ],
};

describe("buildProductData", () => {
  it("собирает Product с ценой за килограмм и рейтингом", () => {
    const data = buildProductData(product);

    expect(data["@type"]).toBe("Product");
    expect(data.name).toBe("Медовик классический");
    expect(data.category).toBe("Торты");
    // В разметку идут только фото — видео отфильтровывается; адреса абсолютные
    expect(data.image).toEqual([`${SITE_URL}/mock/cake-1.svg`]);
    expect(data.offers).toMatchObject({
      price: "2200.00",
      priceCurrency: "RUB",
      priceSpecification: { unitCode: "KGM" },
    });
    expect(data.aggregateRating).toMatchObject({
      ratingValue: 4.5,
      reviewCount: 2,
    });
  });

  it("без отзывов и без фото не добавляет эти поля", () => {
    const data = buildProductData({
      ...product,
      media: [],
      reviews: [],
    });

    expect(data.image).toBeUndefined();
    expect(data.aggregateRating).toBeUndefined();
  });
});

describe("buildOrganizationData", () => {
  it("добавляет адрес самовывоза из настроек", () => {
    const data = buildOrganizationData(mockSettings);
    const graph = data["@graph"] as Record<string, unknown>[];
    const business = graph[1];

    expect(business.address).toMatchObject({
      "@type": "PostalAddress",
      streetAddress: mockSettings.pickupAddress,
      addressCountry: "RU",
    });
  });

  it("без настроек и с пустым адресом адрес не добавляет", () => {
    expect(buildOrganizationData(null)["@graph"]).toBeDefined();
    const business = (buildOrganizationData(null)["@graph"] as Record<string, unknown>[])[1];
    expect(business.address).toBeUndefined();

    const blank = (buildOrganizationData({
      ...mockSettings,
      pickupAddress: "   ",
    })["@graph"] as Record<string, unknown>[])[1];
    expect(blank.address).toBeUndefined();
  });
});

describe("fetchProduct и fetchPublicSettings", () => {
  it("отдают данные публичного API", async () => {
    await expect(fetchProduct("medovik")).resolves.toMatchObject({
      slug: "medovik",
    });
    await expect(fetchPublicSettings()).resolves.toMatchObject({
      deliveryPrice: mockSettings.deliveryPrice,
    });
  });

  it("гасят отказ API в null вместо падения страницы", async () => {
    server.use(
      http.get("/api/v1/products/:slug", () =>
        HttpResponse.json({ message: "Товар не найден" }, { status: 404 }),
      ),
      http.get("/api/v1/settings/public", () =>
        HttpResponse.json({ message: "Сервер недоступен" }, { status: 503 }),
      ),
    );

    await expect(fetchProduct("medovik")).resolves.toBeNull();
    await expect(fetchPublicSettings()).resolves.toBeNull();
  });

  it("в мок-режиме на сервере берут фикстуры вместо пустой разметки", async () => {
    // На сервере MSW не работает: SSR-разметка должна всё равно содержать товар и адрес
    vi.stubGlobal("window", undefined);
    vi.resetModules();
    const seo = await import("./ProductJsonLd");
    const org = await import("./OrganizationJsonLd");

    await expect(seo.fetchProduct("medovik")).resolves.toMatchObject({
      slug: "medovik",
    });
    await expect(org.fetchPublicSettings()).resolves.toMatchObject({
      pickupAddress: mockSettings.pickupAddress,
    });
  });

  it("неизвестный слаг при обрыве связи остаётся без разметки", async () => {
    server.use(http.get("/api/v1/products/:slug", () => HttpResponse.error()));

    await expect(fetchProduct("no-such-cake")).resolves.toBeNull();
  });
});

describe("компоненты разметки", () => {
  it("OrganizationJsonLd без слага рендерит тег script", async () => {
    const { container } = render(
      <OrganizationJsonLd settings={mockSettings} />,
    );
    const script = container.querySelector(
      'script[type="application/ld+json"]',
    );
    expect(script).not.toBeNull();
    expect(JSON.parse(script!.innerHTML)["@graph"]).toHaveLength(2);
  });

  it("ProductJsonLd без слага ничего не рендерит", () => {
    const { container } = render(<ProductJsonLd />);
    expect(
      container.querySelector('script[type="application/ld+json"]'),
    ).toBeNull();
  });
});
