import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import OrderPage from "./page";
import { useCartStore } from "@/store/cart";
import { renderWithProviders } from "../../../test/utils";

/** Страница оформления заявки: пояснение и форма по составу корзины */

describe("страница заявки", () => {
  it("поясняет, что регистрация не нужна", () => {
    useCartStore.setState({ items: [] });
    renderWithProviders(<OrderPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Оформить заявку" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/аккаунт создастся автоматически/)).toBeInTheDocument();
    // Пустая корзина — показываем пустое состояние вместо формы
    expect(screen.getByText("Корзина пуста")).toBeInTheDocument();
  });
});
