import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithProviders } from "../../../../test/utils";
import AdminReviewsRoute, { metadata } from "./page";

/** Маршрут раздела «Отзывы»: отдаёт экран модерации кабинета */

describe("AdminReviewsRoute", () => {
  it("описан заголовком и описанием раздела", () => {
    expect(metadata.title).toBe("Отзывы");
    expect(String(metadata.description)).toContain("Модерация отзывов");
  });

  it("показывает отзыв на проверке из фикстур", async () => {
    renderWithProviders(<AdminReviewsRoute />);

    expect(await screen.findByText(/Чизкейк понравился/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Одобрить" }),
    ).toBeInTheDocument();
  });
});
