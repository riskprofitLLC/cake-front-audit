import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FinalCtaSection } from "./FinalCtaSection";
import { renderWithProviders } from "../../../test/utils";

/** Финальный призыв на главной: каталог и переписка с продавцом */
describe("FinalCtaSection", () => {
  it("объясняет условия заказа без онлайн-оплаты", () => {
    renderWithProviders(<FinalCtaSection />);

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Соберём торт под ваш повод",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Онлайн-оплаты нет/)).toBeInTheDocument();
  });

  it("ведёт в каталог и в переписку с продавцом", () => {
    const { container } = renderWithProviders(<FinalCtaSection />);

    expect(screen.getByRole("link", { name: /Выбрать торт/ })).toHaveAttribute(
      "href",
      "/cakes",
    );
    expect(
      screen.getByRole("link", { name: /Задать вопрос/ }),
    ).toHaveAttribute("href", "/chat");

    // Декоративные торты по углам карточки не мешают чтению
    const illustrations = container.querySelectorAll("svg[viewBox='0 0 120 120']");
    expect(illustrations).toHaveLength(2);
  });
});