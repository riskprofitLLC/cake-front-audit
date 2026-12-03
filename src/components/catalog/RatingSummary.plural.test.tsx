import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RatingSummary } from "./RatingSummary";
import type { ProductReview } from "@/lib/api/types";
import { renderWithProviders } from "../../../test/utils";

/** Сводка рейтинга: склонение слова «отзыв» и пустой список */

const review = (id: string, rating: number): ProductReview => ({
  id,
  rating,
  text: "Вкусно",
  customerName: "Анна",
  createdAt: "2026-11-01T10:00:00.000Z",
});

describe("RatingSummary склонения", () => {
  it("без отзывов не рисует блок", () => {
    renderWithProviders(<RatingSummary reviews={[]} />);
    expect(screen.queryByText(/отзыв/)).toBeNull();
  });

  it("склоняет слово «отзыв» по количеству", () => {
    const { rerender } = renderWithProviders(
      <RatingSummary reviews={[review("r1", 5)]} />,
    );
    expect(screen.getByText("1 отзыв")).toBeInTheDocument();

    rerender(
      <RatingSummary
        reviews={[review("r1", 5), review("r2", 4), review("r3", 3)]}
      />,
    );
    expect(screen.getByText("3 отзыва")).toBeInTheDocument();

    rerender(
      <RatingSummary
        reviews={[
          review("r1", 5),
          review("r2", 4),
          review("r3", 3),
          review("r4", 2),
          review("r5", 1),
          review("r6", 5),
        ]}
      />,
    );
    expect(screen.getByText("6 отзывов")).toBeInTheDocument();
  });
});