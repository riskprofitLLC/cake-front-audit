import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ProductView } from "./ProductView";
import {
  addDays,
  formatRuFullDate,
  toIsoDate,
} from "@/app/order/DeliveryCalendar";
import { renderWithProviders } from "../../../../test/utils";

/** Карточка товара: пресеты массы, сроки, табы и сводка отзывов */

async function openProduct(slug = "medovik") {
  const user = userEvent.setup();
  renderWithProviders(<ProductView slug={slug} />);
  await waitFor(() =>
    expect(
      screen.getByRole("heading", { level: 1, name: "Медовик классический" }),
    ).toBeInTheDocument(),
  );
  return user;
}

const weightInput = () =>
  screen.getByLabelText(/Масса торта/) as HTMLInputElement;

describe("ProductView детали карточки", () => {
  it("ставит массу пресетом по границам товара и пересчитывает итог", async () => {
    const user = await openProduct();

    // Медовик: границы 2..8 кг — пресеты минимум, середина и максимум
    await user.click(screen.getByRole("button", { name: "5 кг" }));
    await waitFor(() => expect(weightInput().value).toBe("5"));
    expect(
      screen.getByText(/Итого за выбранную массу/).parentElement,
    ).toHaveTextContent("11 000 ₽");

    await user.click(screen.getByRole("button", { name: "8 кг" }));
    await waitFor(() => expect(weightInput().value).toBe("8"));
  });

  it("показывает срок изготовления и ближайшую дату получения", async () => {
    await openProduct();

    const ready = addDays(toIsoDate(new Date()), 2);
    expect(
      screen.getByText(new RegExp(formatRuFullDate(ready))),
    ).toBeInTheDocument();
    expect(screen.getByText("Срок изготовления")).toBeInTheDocument();
  });

  it("переключает описание и характеристики табами", async () => {
    const user = await openProduct();

    // По умолчанию открыто описание товара
    const description = screen.getByRole("tab", { name: "Описание" });
    expect(description).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent(
      "Тонкие медовые коржи",
    );

    await user.click(screen.getByRole("tab", { name: "Характеристики" }));
    const panel = screen.getByRole("tabpanel");
    expect(panel).toHaveTextContent("Срок изготовления");
    expect(panel).toHaveTextContent("2 200 ₽/кг");
  });

  it("показывает сводку рейтинга по отзывам товара", async () => {
    await openProduct();

    const summary = screen.getByText("5", { selector: "p" }).closest("div");
    expect(summary?.parentElement).toHaveTextContent("1 отзыв");
  });

  it("держит действие добавления доступным на мобильной ширине", async () => {
    await openProduct();

    // Одна кнопка «В корзину» на все экраны — без дублей в дереве доступности
    expect(screen.getAllByRole("button", { name: "В корзину" })).toHaveLength(
      1,
    );
  });
});
