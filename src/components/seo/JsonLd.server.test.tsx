import { prerender } from "react-dom/static";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import type { ReactNode } from "react";
import {
  OrganizationJsonLd,
  buildOrganizationData,
} from "./OrganizationJsonLd";
import { ProductJsonLd, buildProductData } from "./ProductJsonLd";
import { mockSettings } from "@/lib/mock/fixtures";
import type { ProductDetail } from "@/lib/api/types";
import { server } from "../../../test/mswServer";

/** JSON-LD как серверные компоненты: Suspense-ветки добиваем prerender'ом */

// Серверные компоненты рендерит только prerender из react-dom/static —
// клиентский render в jsdom отказывается рисовать async-компоненты
async function renderToHtml(node: ReactNode): Promise<string> {
  const result = await prerender(node);
  return await new Response(result.prelude).text();
}

function readScript(html: string): Record<string, unknown> | null {
  const match = html.match(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
  );
  return match ? JSON.parse(match[1]) : null;
}

describe("OrganizationJsonLd без готовых настроек", () => {
  it("сам тянет настройки и рисует разметку с адресом самовывоза", async () => {
    const data = readScript(await renderToHtml(<OrganizationJsonLd />));
    const graph = (data?.["@graph"] as Record<string, unknown>[]) ?? [];
    const business = graph.find((node) => node["@type"] === "LocalBusiness");

    expect(business?.address).toMatchObject({
      "@type": "PostalAddress",
      streetAddress: mockSettings.pickupAddress,
      addressCountry: "RU",
    });
  });

  it("при отказе API рисует разметку без адреса", async () => {
    server.use(
      http.get("/api/v1/settings/public", () =>
        HttpResponse.json({ message: "Сервер недоступен" }, { status: 503 }),
      ),
    );

    const data = readScript(await renderToHtml(<OrganizationJsonLd />));
    const graph = (data?.["@graph"] as Record<string, unknown>[]) ?? [];
    const business = graph.find((node) => node["@type"] === "LocalBusiness");

    // Страница не падает: Organization и LocalBusiness остаются без адреса
    expect(graph).toHaveLength(2);
    expect(business?.address).toBeUndefined();
  });
});

describe("ProductJsonLd со слагом", () => {
  it("рисует Product по слагу из публичного API", async () => {
    const data = readScript(
      await renderToHtml(<ProductJsonLd slug="medovik" />),
    );

    expect(data?.["@type"]).toBe("Product");
    expect(data?.name).toBeTruthy();
    expect(data?.offers).toMatchObject({
      priceCurrency: "RUB",
      priceSpecification: { unitCode: "KGM" },
    });
  });

  it("на неизвестном товаре не рисует разметку", async () => {
    server.use(
      http.get("/api/v1/products/:slug", () =>
        HttpResponse.json({ message: "Товар не найден" }, { status: 404 }),
      ),
    );

    const html = await renderToHtml(<ProductJsonLd slug="no-such-cake" />);

    expect(readScript(html)).toBeNull();
  });
});

describe("buildOrganizationData и buildProductData границы", () => {
  it("без отзывов в товаре рейтинг не добавляется", () => {
    const product = {
      id: "p1",
      slug: "medovik",
      title: "Медовик",
      description: "Описание",
      coverUrl: null,
      pricePerKg: "2200.00",
      minWeightKg: null,
      maxWeightKg: null,
      bakingDays: 2,
      effectivePrepaymentPercent: 50,
      category: { id: "c1", slug: "torty", title: "Торты" },
      media: [],
      // Поле необязательное в типе — сборка не должна опираться на его наличие
      reviews: undefined,
    } as unknown as ProductDetail;

    const data = buildProductData(product);

    expect(data.image).toBeUndefined();
    expect(data.aggregateRating).toBeUndefined();
  });

  it("пустой адрес самовывоза не попадает в разметку", () => {
    const business = (
      buildOrganizationData({ ...mockSettings, pickupAddress: "" })[
        "@graph"
      ] as Record<string, unknown>[]
    )[1];

    expect(business.address).toBeUndefined();
  });
});