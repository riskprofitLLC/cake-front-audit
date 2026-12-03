import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import ProductPage from "./page";
import { server } from "../../../../test/mswServer";
import { renderWithProviders } from "../../../../test/utils";

// JSON-LD — асинхронный серверный компонент: в jsdom он не отрисовывается
vi.mock("@/components/seo/ProductJsonLd", () => ({
  ProductJsonLd: () => null,
}));

/** Страница товара: сбой серверной предзагрузки не ломает рендер */

const params = (slug: string) => Promise.resolve({ slug });

describe("страница товара без предзагрузки", () => {
  it("рендерит карточку, даже если SSR-запрос за товаром упал", async () => {
    // Бэкенд недоступен на сервере: предзагрузка молча падает в catch
    server.use(
      http.get("/api/v1/products/:slug", () =>
        HttpResponse.json({ message: "Сервер недоступен" }, { status: 503 }),
      ),
    );

    const page = await ProductPage({ params: params("medovik") });
    renderWithProviders(page);

    // Предзагрузка не отдала данные — карточка сама показывает «Торт не найден»
    expect(await screen.findByText("Торт не найден")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        level: 1,
        name: "Медовик классический",
      }),
    ).toBeNull();
  });
});