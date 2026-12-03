import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { PopularCakesSection } from "./PopularCakesSection";
import { server } from "../../../test/mswServer";
import { renderWithProviders } from "../../../test/utils";

/** Популярные торты: первые товары списка API в сетке карточек */
describe("PopularCakesSection", () => {
  it("показывает заголовок секции и ссылку на все торты", () => {
    renderWithProviders(<PopularCakesSection />);

    expect(
      screen.getByRole("heading", { level: 2, name: "Популярные торты" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Хиты заказов — проверенные рецепты/),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Все торты/ })).toHaveAttribute(
      "href",
      "/cakes",
    );
  });

  it("ждёт загрузку и показывает не больше трёх карточек", async () => {
    const requests: string[] = [];
    const original = window.fetch;
    window.fetch = ((input: RequestInfo) => {
      requests.push(String(input));
      return original(input);
    }) as typeof window.fetch;

    try {
      renderWithProviders(<PopularCakesSection />);

      // До ответа API вместо карточек стоят скелетоны
      expect(screen.queryByRole("heading", { level: 3 })).not.toBeInTheDocument();

      await waitFor(() =>
        expect(
          screen.getByRole("heading", { level: 3, name: "Медовик классический" }),
        ).toBeInTheDocument(),
      );
      expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(3);
      // Лимит подборки уходит в запрос — сервер не присылает лишнего
      expect(requests.some((url) => url.includes("limit=3"))).toBe(true);
    } finally {
      window.fetch = original;
    }
  });

  it("на пустой выдаче остаётся сетка без карточек", async () => {
    server.use(
      http.get("/api/v1/products", () =>
        HttpResponse.json({
          items: [],
          total: 0,
          page: 1,
          limit: 3,
          pages: 0,
        }),
      ),
    );

    renderWithProviders(<PopularCakesSection />);

    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { level: 3 }),
      ).not.toBeInTheDocument(),
    );
  });
  it("на ошибке загрузки не падает и оставляет сетку пустой", async () => {
    server.use(
      http.get("/api/v1/products", () =>
        HttpResponse.json(null, { status: 500 }),
      ),
    );

    const { container } = renderWithProviders(<PopularCakesSection />);

    // Загрузка завершилась отказом API — скелетоны уходят, сетка остаётся пустой
    await waitFor(() =>
      expect(container.querySelectorAll(".animate-pulse")).toHaveLength(0),
    );
    expect(screen.queryByRole("heading", { level: 3 })).not.toBeInTheDocument();
  });
});
