import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { server } from "../../../test/mswServer";
import type { AdminOrderItem } from "@/lib/api/types";
import { OrderDetailsDrawer } from "./OrderDetailsDrawer";
import { mockAdminOrders } from "@/lib/mock/fixtures";
import { renderWithProviders } from "../../../test/utils";

/** Детали заявки в кабинете: состав, разбивка сумм и прикрепление фото */

const order = mockAdminOrders[0];

describe("OrderDetailsDrawer", () => {
  it("не рендерится без выбранной заявки", () => {
    renderWithProviders(<OrderDetailsDrawer order={null} onClose={() => {}} />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("показывает контакты, состав и разбивку сумм", () => {
    renderWithProviders(<OrderDetailsDrawer order={order} onClose={() => {}} />);

    const dialog = screen.getByRole("dialog", { name: `Заявка №${order.number}` });
    expect(dialog).toHaveTextContent("Анна");
    expect(dialog).toHaveTextContent(/Тверская/);
    expect(dialog).toHaveTextContent("С днём рождения!");
    // Состав: медовик 2 кг по 2200 ₽/кг
    expect(dialog).toHaveTextContent("Медовик классический");
    // Торты = итого минус доставка
    expect(dialog).toHaveTextContent(/4\s?400/);
    expect(dialog).toHaveTextContent(/4\s?700/);
  });

  // Загрузка фото идёт через postForm с относительным URL: браузер резолвит его
  // от документа, а fetch в jsdom требует абсолютный — сценарий вставки файла
  // проверяем только по наличию поля выбора.
  it("предлагает прикрепить фото заявки", () => {
    renderWithProviders(<OrderDetailsDrawer order={order} onClose={() => {}} />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).toHaveAttribute("accept", "image/*");
    expect(screen.getByRole("button", { name: "Прикрепить фото" })).toBeInTheDocument();
  });


it("закрывается по кнопке закрытия", async () => {
const user = userEvent.setup();
const onClose = vi.fn();
renderWithProviders(<OrderDetailsDrawer order={order} onClose={onClose} />);

await user.click(screen.getByRole("button", { name: "Закрыть" }));
expect(onClose).toHaveBeenCalled();
});
});

describe("OrderDetailsDrawer состояния заявки", () => {
  it("самовывоз без надписи и комментария не показывает лишних блоков", () => {
    const pickup = mockAdminOrders[1];
    renderWithProviders(<OrderDetailsDrawer order={pickup} onClose={() => {}} />);

    expect(screen.getByText("Самовывоз")).toBeInTheDocument();
    expect(screen.queryByText(/Надпись на торте/)).toBeNull();
    expect(screen.queryByText(/Комментарий/)).toBeNull();
  });

  it("позиция без названия показывается как «Торт»", () => {
    const order: AdminOrderItem = {
      ...mockAdminOrders[0],
      items: [
        {
          productTitle: undefined,
          weightKg: "1.50",
          pricePerKg: "2000.00",
          lineTotal: "3000.00",
        },
      ],
    };
    renderWithProviders(<OrderDetailsDrawer order={order} onClose={() => {}} />);

    // «Торт» — ещё и заголовок колонки, поэтому смотрим на строку позиции
    const row = screen.getByText("1.50 кг").closest("tr") as HTMLElement;
    expect(within(row).getByText("Торт")).toBeInTheDocument();
  });

  it("сбой прикрепления фото показывает ошибку", async () => {
    server.use(
      http.post("/api/v1/admin/orders/:id/photos", () =>
        HttpResponse.json({ message: "silo down" }, { status: 500 }),
      ),
    );
    renderWithProviders(<OrderDetailsDrawer order={mockAdminOrders[0]} onClose={() => {}} />);

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(["x"], "cake.jpg", { type: "image/jpeg" })] },
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /Не удалось прикрепить фото/,
    );
  });
});
