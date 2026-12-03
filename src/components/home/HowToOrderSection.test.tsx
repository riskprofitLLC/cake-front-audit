import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HowToOrderSection } from "./HowToOrderSection";
import { renderWithProviders } from "../../../test/utils";

/** Таймлайн «Как сделать заказ»: четыре шага с нумерацией */
describe("HowToOrderSection", () => {
  it("показывает заголовок секции и кнопку перехода в каталог", () => {
    renderWithProviders(<HowToOrderSection />);

    expect(
      screen.getByRole("heading", { level: 2, name: "Как сделать заказ" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Четыре шага — и торт ваш/),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Выбрать торт" })).toHaveAttribute(
      "href",
      "/cakes",
    );
  });

  it("нумерует четыре шага заказа по порядку", () => {
    const { container } = renderWithProviders(<HowToOrderSection />);

    const steps = [
      "Выберите торт",
      "Соберите заявку",
      "Согласуйте детали",
      "Получите заказ",
    ];
    const items = container.querySelectorAll("ol > li");
    expect(items).toHaveLength(steps.length);
    steps.forEach((title, index) => {
      expect(
        screen.getByRole("heading", { level: 3, name: title }),
      ).toBeInTheDocument();
      // Номер шага выводим цифрой рядом с заголовком
      expect(items[index]).toHaveTextContent(String(index + 1));
    });
  });
});