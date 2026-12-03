import { screen } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import ProductPage from "./page";
import { renderWithProviders } from "../../../../test/utils";

// JSON-LD — асинхронный серверный компонент: в jsdom он не отрисовывается
vi.mock("@/components/seo/ProductJsonLd", () => ({
  ProductJsonLd: () => null,
}));

const params = (slug: string) => Promise.resolve({ slug });

/** Страница товара: предзагрузка упала на самом prefetchQuery */

describe("страница товара при сбое prefetchQuery", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("рендерит карточку, когда prefetchQuery бросает ошибку", async () => {
    // TanStack глотает ошибку queryFn внутри prefetch — роняем сам метод
    const spy = vi
      .spyOn(QueryClient.prototype, "prefetchQuery")
      .mockRejectedValue(new Error("prefetch упал"));

    const page = await ProductPage({ params: params("medovik") });
    renderWithProviders(page);

    expect(spy).toHaveBeenCalledTimes(1);
    // Страница дошла до отрисовки: карточка грузит товар сама
    expect(
      await screen.findByRole("heading", { level: 1, name: "Медовик классический" }),
    ).toBeInTheDocument();
  });
});