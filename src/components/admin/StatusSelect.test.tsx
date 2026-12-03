import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "../../../test/mswServer";
import type { OrderStatus } from "@/lib/api/types";
import { StatusSelect } from "./StatusSelect";
import { ORDER_STATUS_LABELS, STATUS_TRANSITIONS } from "./statusMeta";
import { renderWithProviders } from "../../../test/utils";

/** Селект статуса заявки: переходы строго по таблице контракта */

const BASE = "/api/v1";

const nextStatus = (status: OrderStatus): OrderStatus =>
  STATUS_TRANSITIONS[status][0];

const labelOf = (status: OrderStatus): string => ORDER_STATUS_LABELS[status];

describe("StatusSelect", () => {
  it("выбор текущего статуса не отправляет запрос", async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      http.patch(`${BASE}/admin/orders/:id`, () => {
        calls += 1;
        return HttpResponse.json({});
      }),
    );

    renderWithProviders(<StatusSelect orderId="o-1" status="NEW" />);
    await user.selectOptions(screen.getByLabelText("Статус заявки"), "NEW");
    expect(calls).toBe(0);
  });

  it("разрешённый переход сохраняет статус и показывает тост", async () => {
    const user = userEvent.setup();
    let sent: unknown = null;
    server.use(
      http.patch(`${BASE}/admin/orders/:id`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({});
      }),
    );

    renderWithProviders(<StatusSelect orderId="o-1" status="NEW" />);
    const next = nextStatus("NEW");
    await user.selectOptions(screen.getByLabelText("Статус заявки"), next);

    expect(await screen.findByText(`Статус: ${labelOf(next)}`)).toBeInTheDocument();
    expect(sent).toEqual({ status: next });
  });

  it("ошибка запроса показывает тост ошибки", async () => {
    const user = userEvent.setup();
    server.use(
      http.patch(`${BASE}/admin/orders/:id`, () =>
        HttpResponse.json({ message: "bad transition" }, { status: 400 }),
      ),
    );

    renderWithProviders(<StatusSelect orderId="o-1" status="NEW" />);
    await user.selectOptions(
      screen.getByLabelText("Статус заявки"),
      nextStatus("NEW"),
    );

    expect(
      await screen.findByText("Не удалось сменить статус"),
    ).toBeInTheDocument();
  });
});
