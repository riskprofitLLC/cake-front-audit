import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { MyOrderCard } from "./MyOrderCard";
import { mockMyOrders } from "@/lib/mock/fixtures";
import type { MyOrderItem } from "@/lib/api/types";
import { server } from "../../../test/mswServer";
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
    // Статус дублируется бейджем, подписью шага и итогом таймлайна
    expect(screen.getAllByText("Выполнена").length).toBeGreaterThan(1);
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

  it("показывает превью фото готового торта выполненной заявки", async () => {
    // Список заявок не отдаёт медиа — превью берёт деталь заявки тем же ключом
    server.use(
      http.get("/api/v1/orders/my/o-1001", () =>
        HttpResponse.json({
          ...mockMyOrders[0],
          photos: [
            { url: "/mock/cake-1.svg" },
            { url: "/mock/cake-2.svg" },
            { url: "/mock/cake-3.svg" },
            { url: "/mock/cake-4.svg" },
            { url: "/mock/cake-5.svg" },
          ],
        }),
      ),
    );

    renderWithProviders(<MyOrderCard order={mockMyOrders[0]} />);

    expect(await screen.findByText(/Фото готового торта — 5/)).toBeInTheDocument();
    // В карточке — четыре снимка и счётчик остатка
    expect(screen.getAllByAltText("Фото торта по заявке №1001")).toHaveLength(4);
    expect(screen.getByText("+1")).toBeInTheDocument();
  });

  it("объясняет, что фото ещё нет, у готовой заявки без снимков", async () => {
    server.use(
      http.get("/api/v1/orders/my/o-1002", () =>
        HttpResponse.json({ ...mockMyOrders[1], status: "READY", photos: [] }),
      ),
    );

    renderWithProviders(
      <MyOrderCard order={{ ...mockMyOrders[1], status: "READY" }} />,
    );

    expect(
      await screen.findByText(/Фото готового торта продавец прикрепит/),
    ).toBeInTheDocument();
  });

  it("не запрашивает фото для заявки в работе", async () => {
    let calls =  0;
    server.use(
      http.get("/api/v1/orders/my/:id", () => {
        calls +=  1;
        return HttpResponse.json(mockMyOrders[1]);
      }),
    );

    renderWithProviders(<MyOrderCard order={mockMyOrders[1]} />);

    // Заявка в работе: ни превью, ни лишнего запроса детали
    expect(screen.queryByText(/Фото готового торта/)).toBeNull();
    await waitFor(() => expect(calls).toBe(0));
  });

  it("в раннем статусе предлагает отменить заявку", () => {
    renderWithProviders(<MyOrderCard order={minimal} />);

    expect(screen.getByRole("button", { name: "Отменить заявку" })).toBeInTheDocument();
    expect(screen.queryByText(/Торт уже в работе/)).toBeNull();
  });
});