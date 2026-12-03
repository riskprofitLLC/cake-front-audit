import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MyOrderCard } from "./MyOrderCard";
import { mockMyOrders } from "@/lib/mock/fixtures";
import type { MyOrderItem } from "@/lib/api/types";
import { renderWithProviders } from "../../../test/utils";

/** Карточка заявки в списке кабинета: даты, суммы и быстрые действия */

const minimal: MyOrderItem = {
  id: "o-2001",
  number: 2001,
  status: "NEW",
  totalPrice: "1000.00",
  deliveryPrice: "0.00",
  prepaymentAmount: "500.00",
};

describe("MyOrderCard", () => {
  it("показывает номер, статус и суммы заявки из фикстур", () => {
    renderWithProviders(<MyOrderCard order={mockMyOrders[0]} />);

    expect(
      screen.getByRole("heading", { level: 2, name: "Заявка №1001" }),
    ).toBeInTheDocument();
    // Статус дублируется бейджем и подписью текущего шага таймлайна
    expect(screen.getAllByText("Выполнена")).toHaveLength(2);
    // Дата создания и дата получения со слотом
    expect(screen.getByText(/Создана 17 нояб., 12:15/)).toBeInTheDocument();
    expect(screen.getByText(/20 ноября 2026 г., 12–14/)).toBeInTheDocument();
    expect(screen.getByText("Доставка курьером")).toBeInTheDocument();
    expect(screen.getByText(/4\s?700 ₽/)).toBeInTheDocument();
    expect(screen.getByText(/2\s?200 ₽/)).toBeInTheDocument();
    // Ссылка на детальную страницу заявки
    expect(screen.getByRole("link", { name: "Подробно" })).toHaveAttribute(
      "href",
      "/cabinet/orders/o-1001",
    );
  });

  it("без необязательных полей подставляет прочерки и скрывает бейдж отмены", () => {
    renderWithProviders(<MyOrderCard order={minimal} />);

    expect(screen.getByText(/Создана —/)).toBeInTheDocument();
    // Способ получения неизвестен, слота нет — дата без уточнения
    expect(screen.getAllByText("—")).toHaveLength(2);
    expect(screen.queryByText(/Запрос на отмену у продавца/)).toBeNull();
  });

  it("показывает бейдж запроса на отмену и таймлайн отменённой заявки", () => {
    renderWithProviders(
      <MyOrderCard
        order={{ ...minimal, status: "CANCELLED", cancelRequested: true }}
      />,
    );

    expect(screen.getByText("Запрос на отмену у продавца")).toBeInTheDocument();
    expect(screen.getByText("Отменена")).toBeInTheDocument();
    // Из финального статуса отмена недоступна, повтор заказа — доступен
    expect(screen.queryByRole("button", { name: /Отменить заявку/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Заказать снова" })).toBeInTheDocument();
  });

  it("в раннем статусе предлагает отменить заявку", () => {
    renderWithProviders(<MyOrderCard order={minimal} />);

    expect(screen.getByRole("button", { name: "Отменить заявку" })).toBeInTheDocument();
    expect(screen.queryByText(/Торт уже в работе/)).toBeNull();
  });
});