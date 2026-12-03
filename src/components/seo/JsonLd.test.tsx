import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import {
  OrganizationJsonLd,
  buildOrganizationData,
  fetchPublicSettings,
} from "./OrganizationJsonLd";
import { ProductJsonLd, buildProductData, fetchProduct } from "./ProductJsonLd";
import { server } from "../../../test/mswServer";

/** JSON-LD разметка: отказ API не должен ронять страницу (регрессия HTTP 500) */

function readJsonLd(container: HTMLElement): Record<string, unknown> | null {
  const script = container.querySelector('script[type="application/ld+json"]');
  return script ? JSON.parse(script.innerHTML) : null;
}

// Регрессия: `return promise` внутри try не ловит отказ — нужен `return await`
describe("fetchProduct", () => {
  it("возвращает товар из публичного API", async () => {
    await expect(fetchProduct("medovik")).resolves.toMatchObject({ slug: "medovik" });
  });

  it("гасит 404 в null вместо необработанного отказа", async () => {
    server.use(
      http.get("/api/v1/products/:slug", () =>
        HttpResponse.json({ statusCode: 404, message: "Товар не найден" }, { status: 404 }),
      ),
    );

    await expect(fetchProduct("no-such-cake")).resolves.toBeNull();
  });

  it("гасит недоступность бэкенда в null", async () => {
    server.use(http.get("/api/v1/products/:slug", () => HttpResponse.error()));

    await expect(fetchProduct("medovik")).resolves.toBeNull();
  });
});

describe("fetchPublicSettings", () => {
  it("возвращает настройки витрины", async () => {
    await expect(fetchPublicSettings()).resolves.toMatchObject({
      pickupAddress: expect.stringContaining("Москва"),
    });
  });

  it("гасит отказ бэкенда в null", async () => {
    server.use(http.get("/api/v1/settings/public", () => HttpResponse.error()));

    await expect(fetchPublicSettings()).resolves.toBeNull();
  });
});

describe("buildProductData", () => {
  it("указывает цену за килограмм и единицу KGM", async () => {
    const product = await fetchProduct("medovik");
    const data = buildProductData(product!);
    const offers = data.offers as Record<string, unknown>;

    expect(data["@type"]).toBe("Product");
    expect(offers.priceCurrency).toBe("RUB");
    expect((offers.priceSpecification as Record<string, unknown>).unitCode).toBe("KGM");
  });
});

describe("buildOrganizationData", () => {
  it("добавляет адрес самовывоза из настроек", () => {
    const data = buildOrganizationData({
      deliveryPrice: "300.00",
      prepaymentDefaultPercent: "50",
      pickupAddress: "Москва, Пушкина 1",
      deliverySlots: [],
    });
    const graph = data["@graph"] as Record<string, unknown>[];
    const business = graph.find((node) => node["@type"] === "LocalBusiness");

    expect((business?.address as Record<string, unknown>).streetAddress).toBe("Москва, Пушкина 1");
  });

  it("обходится без адреса, когда настроек нет", () => {
    const data = buildOrganizationData(null);
    const graph = data["@graph"] as Record<string, unknown>[];
    const business = graph.find((node) => node["@type"] === "LocalBusiness");

    expect(business?.address).toBeUndefined();
  });
});

describe("обёртки разметки", () => {
  it("ProductJsonLd без слага не рендерит ничего", () => {
    const view = render(<ProductJsonLd />);

    expect(view.container.querySelector("script")).toBeNull();
  });

  it("OrganizationJsonLd с готовыми настройками рендерит разметку сразу", () => {
    const view = render(
      <OrganizationJsonLd
        settings={{
          deliveryPrice: "300.00",
          prepaymentDefaultPercent: "50",
          pickupAddress: "Москва, Пушкина 1",
          deliverySlots: [],
        }}
      />,
    );

    const data = readJsonLd(view.container);
    const graph = (data?.["@graph"] as Record<string, unknown>[]) ?? [];
    const business = graph.find((node) => node["@type"] === "LocalBusiness");
    expect((business?.address as Record<string, unknown>).streetAddress).toBe(
      "Москва, Пушкина 1",
    );
  });
});