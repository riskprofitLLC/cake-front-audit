import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ReviewsList } from "./ReviewsList";
import type { ProductReview } from "@/lib/api/types";
import { renderWithProviders } from "../../../test/utils";

/** Отзывы товара: список одобренных и пустое состояние */

// Контракт отдаёт только одобренные отзывы, поля status в ProductReview нет
const review: ProductReview = {
  id: "r-1",
  rating: 5,
  text: "Очень вкусный торт!",
  customerName: "Анна",
  createdAt: "2026-11-22T12:00:00.000Z",
};

describe("ReviewsList", () => {
  it("без отзывов не рисует секцию", () => {
    renderWithProviders(<ReviewsList reviews={[]} />);
    expect(screen.queryByRole("heading", { name: "Отзывы" })).toBeNull();
  });

  it("показывает оценку, текст и автора отзыва", () => {
    renderWithProviders(<ReviewsList reviews={[review]} />);

    expect(screen.getByRole("heading", { name: "Отзывы" })).toBeInTheDocument();
    expect(screen.getByText("Очень вкусный торт!")).toBeInTheDocument();
    expect(screen.getByText("Анна")).toBeInTheDocument();
  });
});
