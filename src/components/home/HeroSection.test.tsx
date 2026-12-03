import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { HeroSection } from "./HeroSection";
import { server } from "../../../test/mswServer";
import { renderWithProviders } from "../../../test/utils";

// Публичный каталог мока: 7 опубликованных товаров, минимальная цена 1900 ₽/кг
const PUBLISHED_TOTAL = 7;
const CATEGORIES_TOTAL = 3;

describe("HeroSection", () => {
  it("показывает оффер и два CTA", () => {
    renderWithProviders(<HeroSection />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /Торты на заказ из натуральных ингредиентов/,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Смотреть каталог/ }),
    ).toHaveAttribute("href", "/cakes");
    expect(
      screen.getByRole("link", { name: "Как сделать заказ" }),
    ).toHaveAttribute("href", "/#how-to-order");
  });

  it("берёт числа блока доверия из API, а не из хардкода (баг №15)", async () => {
    renderWithProviders(<HeroSection />);

    await waitFor(() =>
      expect(screen.getByText(String(PUBLISHED_TOTAL))).toBeInTheDocument(),
    );
    expect(screen.getByText("товаров в каталоге")).toBeInTheDocument();
    expect(screen.getByText(String(CATEGORIES_TOTAL))).toBeInTheDocument();
    expect(screen.getByText("категорий десертов")).toBeInTheDocument();
    // Минимальная цена за кг из каталога: 1900 ₽ у «Капкейки ассорти»
    expect(screen.getByText(/от 1\s?900 ₽/)).toBeInTheDocument();
  });
});

describe("HeroSection: пустой каталог", () => {
  it("на пустом каталоге показывает прочерк и скелетоны вместо чисел", async () => {
    server.use(
      http.get("/api/v1/products", () =>
        HttpResponse.json({ items: [], total: 0, page: 1, limit: 1, pages: 0 }),
      ),
      http.get("/api/v1/categories", () => HttpResponse.json([])),
    );

    const { container } = renderWithProviders(<HeroSection />);

    // Ноль товаров не выдаём за количество — в блоке доверия прочерк
    await waitFor(() =>
      expect(screen.getByText("—")).toBeInTheDocument(),
    );
    expect(screen.queryByText("товаров в каталоге")).toBeInTheDocument();
    // Категорий и минимальной цены нет — на их месте скелетоны, подписи остаются
    expect(screen.getByText("категорий десертов")).toBeInTheDocument();
    expect(screen.getByText("цена за килограмм")).toBeInTheDocument();
    expect(container.querySelectorAll(".animate-pulse")).toHaveLength(2);
    expect(screen.queryByText(/от 1\s?900 ₽/)).not.toBeInTheDocument();
  });
});
