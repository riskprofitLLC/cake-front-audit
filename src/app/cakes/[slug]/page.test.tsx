import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { server } from "../../../../test/mswServer";
import ProductPage, { generateMetadata } from "./page";
import { renderWithProviders } from "../../../../test/utils";

// JSON-LD — асинхронный серверный компонент: в jsdom он не отрисовывается,
// поэтому подменяем его заглушкой и проверяем саму страницу товара.
vi.mock("@/components/seo/ProductJsonLd", () => ({
  ProductJsonLd: () => null,
}));

/** Страница товара: метаданные из API и рендер карточки */

const params = (slug: string) => Promise.resolve({ slug });

describe("страница товара", () => {
  it("отдаёт метаданные товара с абсолютной OG-картинкой", async () => {
    const metadata = await generateMetadata({ params: params("medovik") });

    expect(metadata.title).toBe("Медовик классический — торт на заказ");
    // Описание обрезаем до 160 символов под поисковики
    expect(metadata.description?.length).toBeLessThanOrEqual(160);
    expect(metadata.description).not.toHaveLength(0);
    expect(metadata.metadataBase?.toString()).toBe("http://localhost:5273/");
    expect(metadata.openGraph).toMatchObject({
      title: "Медовик классический",
      images: [expect.stringContaining("/mock/")],
    });
  });

  it("на неизвестном товаре отдаёт базовые метаданные", async () => {
    const metadata = await generateMetadata({ params: params("no-such-cake") });

    expect(metadata).toEqual({
      title: "Торт на заказ",
      description: "Торт на заказ из кондитерской.",
    });
  });

  it("без фото в метаданных не добавляет OG-картинки", async () => {
    server.use(
      http.get("/api/v1/products/:slug", () =>
        HttpResponse.json({
          slug: "medovik",
          title: "Торт без фото",
          description: "Описание торта без медиа",
          media: [],
          reviews: [],
        }),
      ),
    );

    const metadata = await generateMetadata({ params: params("medovik") });
    expect(metadata.openGraph).not.toHaveProperty("images");
  });

  it("рендерит разметку и карточку товара", async () => {
    // Асинхронный серверный компонент вызываем напрямую, как это делает Next
    const page = await ProductPage({ params: params("medovik") });
    renderWithProviders(page);

    await waitFor(() =>
      expect(
        screen.getByRole("heading", { level: 1, name: "Медовик классический" }),
      ).toBeInTheDocument(),
    );
    // Карточка отрисована внутри страницы — значит страница отдала дерево
    expect(screen.getByRole("button", { name: /В корзину/ })).toBeInTheDocument();
  });
});
