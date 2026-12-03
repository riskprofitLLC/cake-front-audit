import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AdvantagesSection } from "./AdvantagesSection";
import { renderWithProviders } from "../../../test/utils";

/** Блок УТП: три принципа кондитерской со своими иконками */
describe("AdvantagesSection", () => {
  it("показывает заголовок секции и подзаголовок", () => {
    renderWithProviders(<AdvantagesSection />);

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Почему заказывают у нас",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Три принципа, которые не менялись ни для одного торта.",
      ),
    ).toBeInTheDocument();
  });

  it("раскрывает все три принципа с иконками", () => {
    const { container } = renderWithProviders(<AdvantagesSection />);

    const titles = [
      "Свежие ингредиенты",
      "Ручная работа",
      "Индивидуальный дизайн",
    ];
    for (const title of titles) {
      expect(
        screen.getByRole("heading", { level: 3, name: title }),
      ).toBeInTheDocument();
    }
    expect(
      screen.getByText(/Натуральные сливочное масло и сливки/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Каждый торт собран вручную/)).toBeInTheDocument();
    expect(screen.getByText(/Оформление под повод/)).toBeInTheDocument();

    // Иконка у каждого принципа — декоративная, поэтому скрыта от скринридера
    const icons = container.querySelectorAll("svg[aria-hidden='true']");
    expect(icons).toHaveLength(titles.length);
  });
});