import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { CategoriesSection } from "./CategoriesSection";
import { server } from "../../../test/mswServer";
import { renderWithProviders } from "../../../test/utils";

/** Сетка категорий каталога: данные из публичного API, свои иллюстрации */
describe("CategoriesSection", () => {
  it("показывает заголовок секции и ссылку на весь каталог", () => {
    renderWithProviders(<CategoriesSection />);

    expect(
      screen.getByRole("heading", { level: 2, name: "Категории" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Выберите повод — от классических тортов/),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Весь каталог/ })).toHaveAttribute(
      "href",
      "/cakes",
    );
  });

  it("ждёт загрузку и только потом рисует карточки категорий", async () => {
    renderWithProviders(<CategoriesSection />);

    // До ответа API вместо сетки категорий стоят скелетоны
    expect(screen.queryByRole("link", { name: /Торты/ })).not.toBeInTheDocument();

    await waitFor(() =>
      expect(screen.getByRole("link", { name: /Торты/ })).toBeInTheDocument(),
    );
    expect(
      screen.getByRole("link", { name: /Пирожные и капкейки/ }),
    ).toHaveAttribute("href", "/cakes?categorySlug=pirozhnye");
    expect(
      screen.getByRole("link", { name: /Подарочные наборы/ }),
    ).toHaveAttribute("href", "/cakes?categorySlug=podarochnye");
  });

  it("для неизвестного слага берёт рисунок торта, а не пустое место", async () => {
    server.use(
      http.get("/api/v1/categories", () =>
        HttpResponse.json([
          {
            id: "cat-new",
            slug: "deserty",
            title: "Десерты",
            sortOrder: 4,
          },
        ]),
      ),
    );

    const { container } = renderWithProviders(<CategoriesSection />);

    await waitFor(() =>
      expect(screen.getByRole("link", { name: /Десерты/ })).toBeInTheDocument(),
    );
    // Иллюстрация по умолчанию — торт; рисуночный svg остаётся в карточке
    const illustration = container.querySelector(
      "a[href='/cakes?categorySlug=deserty'] svg",
    );
    expect(illustration).not.toBeNull();
  });

  it("на пустом списке категорий не рисует ни одной карточки", async () => {
    server.use(http.get("/api/v1/categories", () => HttpResponse.json([])));

    const { container } = renderWithProviders(<CategoriesSection />);

    await waitFor(() =>
      expect(
        screen.queryByRole("link", { name: /Смотреть подборку/ }),
      ).not.toBeInTheDocument(),
    );
    expect(container.querySelectorAll("a[href^='/cakes?categorySlug=']"))
      .toHaveLength(0);
  });

  it("на ошибке загрузки не падает и оставляет сетку пустой", async () => {
    server.use(
      http.get("/api/v1/categories", () =>
        HttpResponse.json(null, { status: 500 }),
      ),
    );

    const { container } = renderWithProviders(<CategoriesSection />);

    // Данных нет и загрузка завершилась — секция остаётся пустой, но живой
    await waitFor(() =>
      expect(
        container.querySelectorAll(".animate-pulse"),
      ).toHaveLength(0),
    );
    expect(container.querySelectorAll("a[href^='/cakes?categorySlug=']"))
      .toHaveLength(0);
  });
});
