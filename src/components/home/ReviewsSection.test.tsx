import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { ReviewsSection } from "./ReviewsSection";
import { mockProductDetails } from "@/lib/mock/fixtures";
import { server } from "../../../test/mswServer";
import { renderWithProviders } from "../../../test/utils";

// В фикстурах одобрённые отзывы есть у первых трёх товаров подборки
const REVIEWS_IN_FIXTURES = 3;

describe("ReviewsSection", () => {
  it("показывает одобренные отзывы и честную подпись об ограничении (баг №6)", async () => {
    renderWithProviders(<ReviewsSection />);

    // В фикстурах текст отзыва одинаковый у трёх товаров — считаем карточки
    await waitFor(() =>
      expect(screen.getAllByText(/Заказывали на день рождения/)).toHaveLength(
        REVIEWS_IN_FIXTURES,
      ),
    );
    expect(screen.getAllByRole("figure")).toHaveLength(REVIEWS_IN_FIXTURES);
    // Не выдаём подборку за все отзывы сайта
    expect(
      screen.getByText(/Показываем отзывы о товарах из подборки витрины/),
    ).toBeInTheDocument();
  });

  it("не просит лишние товары: хватает первых трёх с отзывами", async () => {
    const requests: string[] = [];
    const original = window.fetch;
    window.fetch = ((input: RequestInfo) => {
      requests.push(String(input));
      return original(input);
    }) as typeof window.fetch;

    try {
      renderWithProviders(<ReviewsSection />);
      await waitFor(() =>
        expect(screen.getAllByText(/Заказывали на день рождения/)).toHaveLength(
          REVIEWS_IN_FIXTURES,
        ),
      );
    } finally {
      window.fetch = original;
    }

    const productRequests = requests.filter((url) =>
      /\/products\/[^?]+$/.test(url),
    );
    // Один запрос списка + детали только тех товаров, где ещё не набрали отзывы
    expect(productRequests.length).toBeLessThanOrEqual(REVIEWS_IN_FIXTURES);
  });


  it("не добирает отзывы из следующего товара, когда три уже набраны", async () => {
    const requested: string[] = [];
    server.use(
      http.get("/api/v1/products/:slug", ({ params }) => {
        const slug = String(params.slug);
        requested.push(slug);
        return HttpResponse.json({
          ...mockProductDetails[slug],
          reviews: [5, 4, 3, 2].map((rating, index) => ({
            id: `r-${slug}-${index}`,
            rating,
            text: `Отзыв с оценкой ${rating}`,
            customerName: "Ольга",
            createdAt: "2026-11-14T10:20:00.000Z",
          })),
        });
      }),
    );

    renderWithProviders(<ReviewsSection />);

    // Три отзыва набираются внутри первого товара — детали второго не нужны
    await waitFor(() =>
      expect(screen.getAllByRole("figure")).toHaveLength(
        REVIEWS_IN_FIXTURES,
      ),
    );
    expect(requested).toHaveLength(1);
  });

  it("рисует незаполненные звёзды у оценки ниже пяти", async () => {
    server.use(
      http.get("/api/v1/products/:slug", ({ params }) => {
        const slug = String(params.slug);
        return HttpResponse.json({
          ...mockProductDetails[slug],
          reviews: [
            {
              id: `r-${slug}-1`,
              rating: 3,
              text: "Вкусно, но оформили не как на фото",
              customerName: "Ирина",
              createdAt: "2026-11-14T10:20:00.000Z",
            },
          ],
        });
      }),
    );

    renderWithProviders(<ReviewsSection />);

    await waitFor(() =>
      expect(screen.getAllByLabelText("Оценка 3 из 5")).toHaveLength(
        REVIEWS_IN_FIXTURES,
      ),
    );
    // Три звезды закрашены по оценке, две остаются пустыми
    const rating = screen.getAllByLabelText("Оценка 3 из 5")[0];
    expect(rating.querySelectorAll("svg")).toHaveLength(5);
    expect(rating.querySelectorAll(".fill-gold-500")).toHaveLength(3);
    expect(rating.querySelectorAll(".text-cream-300")).toHaveLength(2);
  });

  it("показывает заглушку, если одобренных отзывов нет", async () => {
    server.use(
      http.get("/api/v1/products/:slug", ({ params }) =>
        HttpResponse.json({
          ...mockProductDetails[String(params.slug)],
          reviews: [],
        }),
      ),
    );

    renderWithProviders(<ReviewsSection />);

    await waitFor(() =>
      expect(
        screen.getByText(/Отзывов пока нет — первым напишите вы/),
      ).toBeInTheDocument(),
    );
    expect(screen.queryAllByRole("figure")).toHaveLength(0);
  });
});
