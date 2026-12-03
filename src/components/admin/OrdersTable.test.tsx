import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { OrdersTable } from "./OrdersTable";
import { StatsCards } from "./StatsCards";
import { STATUS_TRANSITIONS } from "./statusMeta";
import { mockAdminOrders } from "@/lib/mock/fixtures";
import type { OrderStatus } from "@/lib/api/types";
import { renderWithProviders } from "../../../test/utils";

/** Кабинет продавца: таблица заявок и смена статуса только по разрешённым переходам */

const statusSelect = (row: HTMLElement) =>
  within(row).getByLabelText("Статус заявки") as HTMLSelectElement;

const rowOf = (number: number) =>
  screen.getByText(`№${number}`).closest("tr") as HTMLElement;

describe("OrdersTable", () => {
  it("показывает заявки с контактами, датой и суммой", () => {
    renderWithProviders(<OrdersTable orders={mockAdminOrders} onOpen={() => {}} />);

    const row = rowOf(1001);
    expect(within(row).getByText("Анна")).toBeInTheDocument();
    expect(within(row).getByRole("link", { name: "+7 916 555-11-22" })).toHaveAttribute(
      "href",
      "tel:+7916555-11-22",
    );
    expect(within(row).getByText("Телефон")).toBeInTheDocument();
    expect(within(row).getByText(/4\s?700/)).toBeInTheDocument();
    // Статус виден и бейджем, и текущим значением селекта
    expect(within(row).getAllByText("Выполнена").length).toBeGreaterThan(0);
    expect(statusSelect(row).value).toBe("DONE");
  });

  it("скрывает недоступные переходы статуса", () => {
    renderWithProviders(<OrdersTable orders={mockAdminOrders} onOpen={() => {}} />);

    // NEW → только CONFIRMED и CANCELLED
    const newRow = statusSelect(rowOf(1003));
    expect(Array.from(newRow.options).map((option) => option.value)).toEqual([
      "NEW",
      ...STATUS_TRANSITIONS.NEW,
    ]);
    expect(newRow.value).toBe("NEW");

    // DONE → только возврат в IN_PROGRESS
    const doneRow = statusSelect(rowOf(1001));
    expect(Array.from(doneRow.options).map((option) => option.value)).toEqual([
      "DONE",
      ...STATUS_TRANSITIONS.DONE,
    ]);

    // READY → DONE и CANCELLED, без IN_PROGRESS
    const readyRow = statusSelect(rowOf(1005));
    expect(Array.from(readyRow.options).map((option) => option.value)).toEqual([
      "READY",
      ...STATUS_TRANSITIONS.READY,
    ]);
  });

  it("меняет статус заявки через PATCH и подтверждает тостом", async () => {
    const user = userEvent.setup();
    renderWithProviders(<OrdersTable orders={mockAdminOrders} onOpen={() => {}} />);

    await user.selectOptions(statusSelect(rowOf(1003)), "CONFIRMED");

    // Мок PATCH /admin/orders/:id применяет статус — ждём подтверждение интерфейса
    await waitFor(() =>
      expect(screen.getByText("Статус: Подтверждена")).toBeInTheDocument(),
    );
  });
});

describe("StatsCards", () => {
  it("показывает выручку месяца и счётчики по всем статусам", () => {
    const counts = Object.fromEntries(
      (Object.keys(STATUS_TRANSITIONS) as OrderStatus[]).map((status) => [status, 0]),
    ) as Record<OrderStatus, number>;
counts.NEW = 1;
counts.DONE = 2;

renderWithProviders(<StatsCards counts={counts} revenue={9400} />);

expect(screen.getByText(/9\s?400/)).toBeInTheDocument();
expect(screen.getByText("Новая").parentElement).toHaveTextContent("1");
expect(screen.getByText("Выполнена").parentElement).toHaveTextContent("2");
});
});

describe("OrdersTable детали заявки", () => {
  it("кнопка «Детали» отдаёт выбранную заявку наружу", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    renderWithProviders(<OrdersTable orders={mockAdminOrders} onOpen={onOpen} />);

    await user.click(within(rowOf(1001)).getByRole("button", { name: "Детали" }));
    expect(onOpen).toHaveBeenCalledWith(mockAdminOrders[0]);
  });
});
