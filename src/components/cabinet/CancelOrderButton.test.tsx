import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { server } from "../../../test/mswServer";
import { CancelOrderButton, cancelModeOf } from "./CancelOrderButton";
import { api } from "@/lib/api/client";
import type { MyOrderItem } from "@/lib/api/types";
import { useAuthStore } from "@/store/auth";
import { renderWithProviders } from "../../../test/utils";

/** Отмена заявки из кабинета: режим по статусу, диалог и реакция на ошибки */

const order = (overrides: Partial<MyOrderItem> = {}): MyOrderItem => ({
  id: "o-1003",
  number: 1003,
  status: "NEW",
  totalPrice: "7300.00",
  deliveryPrice: "300.00",
  prepaymentAmount: "3500.00",
  ...overrides,
});

// Кнопка подтверждения в диалоге повторяет подпись кнопки открытия — берём последнюю
function confirmButton(name: RegExp): HTMLElement {
  const buttons = screen.getAllByRole("button", { name });
  return buttons.at(-1) as HTMLElement;
}

describe("cancelModeOf", () => {
  it("из ранних статусов отменяет сразу", () => {
    expect(cancelModeOf("NEW")).toBe("immediate");
    expect(cancelModeOf("CONFIRMED")).toBe("immediate");
  });

  it("из поздних статусов просит согласование продавца", () => {
    expect(cancelModeOf("IN_PROGRESS")).toBe("request");
    expect(cancelModeOf("READY")).toBe("request");
  });

  it("в финальных статусах кнопки нет", () => {
    expect(cancelModeOf("DONE")).toBe("none");
    expect(cancelModeOf("CANCELLED")).toBe("none");
  });
});

describe("CancelOrderButton", () => {
  beforeEach(async () => {
    // Токен покупателя берём у мока по коду на email — его же ждут ручки кабинета
    const { data } = await api.post<{
      accessToken: string;
      customer: { id: string; email: string; name: string | null; phone: string | null };
    }>("/auth/customer/verify-code", { email: "anna@example.com", code: "123456" });
    useAuthStore.setState({ token: data.accessToken, customer: data.customer });
  });

  it("в финальном статусе не рендерит кнопку", () => {
    renderWithProviders(<CancelOrderButton order={order({ status: "DONE" })} />);

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("для раннего статуса открывает диалог и закрывает его отменой", async () => {
    const user = userEvent.setup();
    renderWithProviders(<CancelOrderButton order={order()} />);

    expect(screen.getByRole("button", { name: "Отменить заявку" })).toBeInTheDocument();
    expect(screen.queryByText(/Торт уже в работе/)).toBeNull();

    await user.click(screen.getByRole("button", { name: "Отменить заявку" }));
    expect(screen.getByRole("dialog")).toHaveAccessibleName(
      "Отменить заявку №1003?",
    );
    expect(screen.getByText(/Заявка будет отменена сразу/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Отмена" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("для позднего статуса предупреждает о согласовании продавцом", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <CancelOrderButton order={order({ status: "IN_PROGRESS" })} />,
    );

    await user.click(screen.getByRole("button", { name: "Запросить отмену" }));
    expect(
      screen.getByText(/Торт уже в работе — отмену согласует продавец/),
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toHaveAccessibleName(
      "Запросить отмену заявки №1003?",
    );
  });

  it("отмена из раннего статуса закрывает диалог и рапортует тостом", async () => {
    const user = userEvent.setup();
    renderWithProviders(<CancelOrderButton order={order()} />);

    await user.click(screen.getByRole("button", { name: "Отменить заявку" }));
    await user.click(confirmButton(/^Отменить заявку$/));

    // Мок отвечает 200 и переводит заявку в CANCELLED
    expect(await screen.findByText(/Заявка №1003 отменена/)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("запрос согласования из позднего статуса отвечает тостом продавцу", async () => {
    server.use(
      http.post("/api/v1/orders/my/:id/cancel", () =>
        HttpResponse.json({ ...order({ status: "READY" }) }, { status: 202 }),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<CancelOrderButton order={order({ status: "READY" })} />);

    await user.click(screen.getByRole("button", { name: "Запросить отмену" }));
    await user.click(confirmButton(/^Отправить запрос$/));

    expect(
      await screen.findByText(/Запрос на отмену отправлен продавцу/),
    ).toBeInTheDocument();
  });

  it("конфликт статуса объясняется текстом под кнопкой", async () => {
    server.use(
      http.post("/api/v1/orders/my/:id/cancel", () =>
        HttpResponse.json(
          { statusCode: 409, message: "Order cannot be cancelled", error: "Conflict" },
          { status: 409 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<CancelOrderButton order={order()} />);

    await user.click(screen.getByRole("button", { name: "Отменить заявку" }));
    await user.click(confirmButton(/^Отменить заявку$/));

    expect(
      await screen.findByText(/Эту заявку уже нельзя отменить — статус изменился/),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("другая ошибка сервера показывается как есть под кнопкой", async () => {
    server.use(
      http.post("/api/v1/orders/my/:id/cancel", () =>
        HttpResponse.json(
          { statusCode: 500, message: ["server exploded"], error: "Internal Server Error" },
          { status: 500 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<CancelOrderButton order={order()} />);

    await user.click(screen.getByRole("button", { name: "Отменить заявку" }));
    await user.click(confirmButton(/^Отменить заявку$/));

    expect(await screen.findByText("server exploded")).toBeInTheDocument();
  });
});
