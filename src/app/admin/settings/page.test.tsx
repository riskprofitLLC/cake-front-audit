import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import AdminSettingsPage from "./page";
import { mockSettings } from "@/lib/mock/fixtures";
import { server } from "../../../../test/mswServer";
import { renderWithProviders } from "../../../../test/utils";

/** Настройки кабинета: загрузка, валидация формы и сохранение */

const BASE = "/api/v1";

function servePublicSettings(slots: string[]) {
  server.use(
    http.get(`${BASE}/settings/public`, () =>
      HttpResponse.json({
        deliveryPrice: mockSettings.deliveryPrice,
        prepaymentDefaultPercent: mockSettings.prepaymentDefaultPercent,
        pickupAddress: mockSettings.pickupAddress,
        deliverySlots: slots,
      }),
    ),
  );
}

describe("AdminSettingsPage загрузка", () => {
  it("показывает скелетон пока настройки грузятся", () => {
    server.use(
      http.get(`${BASE}/admin/settings`, async () => {
        await new Promise<never>(() => {});
      }),
    );

    renderWithProviders(<AdminSettingsPage />);

    expect(document.querySelectorAll(".animate-pulse").length).toBeGreaterThan(
      0,
    );
  });

  it("ошибка загрузки даёт повторный запрос вместо совета обновить страницу", async () => {
    let calls =  0;
    server.use(
      http.get(`${BASE}/admin/settings`, () => {
        calls +=  1;
        return HttpResponse.json({ message: "boom" }, { status: 500 });
      }),
    );

    renderWithProviders(<AdminSettingsPage />);

    expect(
      await screen.findByText("Не удалось загрузить настройки"),
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText(/^Стоимость доставки/),
    ).not.toBeInTheDocument();

    // «Повторить» уходит новым запросом настроек
    await userEvent.click(screen.getByRole("button", { name: "Повторить" }));
    await waitFor(() => expect(calls).toBeGreaterThan(1));
  });
});

describe("AdminSettingsPage форма", () => {
  it("заполняется значениями настроек и интервалами витрины", async () => {
    renderWithProviders(<AdminSettingsPage />);

    expect(await screen.findByLabelText(/^Стоимость доставки/)).toHaveValue(
      String(Number(mockSettings.deliveryPrice)),
    );
    expect(screen.getByLabelText(/^Предоплата по умолчанию/)).toHaveValue(
      String(Number(mockSettings.prepaymentDefaultPercent)),
    );
    expect(screen.getByLabelText(/^Адрес самовывоза/)).toHaveValue(
      mockSettings.pickupAddress,
    );
    expect(screen.getByLabelText("Интервал 1")).toHaveValue("10–12");
  });

  it("сохраняет изменения и шлёт их по контракту", async () => {
    const user = userEvent.setup();
    let payload: Record<string, unknown> | null = null;
    server.use(
      http.patch(`${BASE}/admin/settings`, async ({ request }) => {
        payload = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          deliveryPrice: "350.00",
          prepaymentDefaultPercent: "60",
          pickupAddress: "Москва, ул. Пекарская, 7",
        });
      }),
    );

    renderWithProviders(<AdminSettingsPage />);
    const price = await screen.findByLabelText(/^Стоимость доставки/);
    await user.clear(price);
    await user.type(price, "350");
    const percent = screen.getByLabelText(/^Предоплата по умолчанию/);
    await user.clear(percent);
    await user.type(percent, "60");
    await user.click(
      screen.getByRole("button", { name: "Сохранить настройки" }),
    );

    expect(await screen.findByText("Настройки сохранены")).toBeInTheDocument();
    // Процент уходит целым числом, интервалы — обрезанными строками
    expect(payload).toMatchObject({
      deliveryPrice: "350",
      prepaymentDefaultPercent: 60,
      deliverySlots: mockSettings.deliverySlots,
    });
  });

  it("показывает ошибку сохранения тостом", async () => {
    const user = userEvent.setup();
    server.use(
      http.patch(`${BASE}/admin/settings`, () =>
        HttpResponse.json({ message: "Не сегодня" }, { status: 400 }),
      ),
    );

    renderWithProviders(<AdminSettingsPage />);
    await user.click(
      await screen.findByRole("button", { name: "Сохранить настройки" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("Не сегодня");
  });

  it("проверяет стоимость доставки и процент предоплаты", async () => {
    const user = userEvent.setup();

    renderWithProviders(<AdminSettingsPage />);
    const price = await screen.findByLabelText(/^Стоимость доставки/);
    await user.clear(price);
    await user.type(price, "двести");
    const percent = screen.getByLabelText(/^Предоплата по умолчанию/);
    await user.clear(percent);
    await user.type(percent, "5");
    await user.click(
      screen.getByRole("button", { name: "Сохранить настройки" }),
    );

    expect(
      screen.getByText("Стоимость доставки — число не меньше нуля"),
    ).toBeInTheDocument();
    expect(screen.getByText("Предоплата от 10% до 100%")).toBeInTheDocument();
  });

  it("требует хотя бы один интервал доставки", async () => {
    const user = userEvent.setup();

    renderWithProviders(<AdminSettingsPage />);
    const first = await screen.findByLabelText("Интервал 1");
    expect(first).toBeInTheDocument();

    // Удаляем все интервалы фикстур — сохранить станет нельзя
    for (let index = mockSettings.deliverySlots.length; index > 0; index -= 1) {
      await user.click(
        screen.getByRole("button", { name: `Удалить интервал ${index}` }),
      );
    }
    await user.click(
      screen.getByRole("button", { name: "Сохранить настройки" }),
    );

    expect(screen.getByText("Интервалов от 1 до 20")).toBeInTheDocument();
  });

  it("добавляет и удаляет интервал доставки", async () => {
    const user = userEvent.setup();

    renderWithProviders(<AdminSettingsPage />);
    const total = mockSettings.deliverySlots.length;
    expect(
      await screen.findByLabelText(`Интервал ${total}`),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Добавить интервал" }));
    const added = screen.getByLabelText(`Интервал ${total + 1}`);
    expect(added).toHaveValue("");
    await user.type(added, "20–22");

    await user.click(
      screen.getByRole("button", { name: `Удалить интервал ${total + 1}` }),
    );

    expect(
      screen.queryByLabelText(`Интервал ${total + 1}`),
    ).not.toBeInTheDocument();
  });

  it("скрывает добавление интервала на лимите контракта", async () => {
    servePublicSettings(
      Array.from({ length: 20 }, (_, index) => `слот-${index}`),
    );

    renderWithProviders(<AdminSettingsPage />);

    expect(await screen.findByLabelText("Интервал 20")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Добавить интервал" }),
    ).not.toBeInTheDocument();
  });
});

describe("AdminSettingsPage валидация", () => {
  it("проверяет длину адреса самовывоза", async () => {
    const user = userEvent.setup();

    renderWithProviders(<AdminSettingsPage />);
    const address = await screen.findByLabelText(/^Адрес самовывоза/);
    await user.clear(address);
    await user.paste("я".repeat(501));
    await user.click(
      screen.getByRole("button", { name: "Сохранить настройки" }),
    );

    expect(screen.getByText("Адрес до 500 символов")).toBeInTheDocument();
  });

  it("проверяет пустой интервал среди заполненных", async () => {
    const user = userEvent.setup();

    renderWithProviders(<AdminSettingsPage />);
    const second = await screen.findByLabelText("Интервал 2");
    await user.clear(second);
    await user.click(
      screen.getByRole("button", { name: "Сохранить настройки" }),
    );

    expect(
      screen.getByText("Каждый интервал до 20 символов и не пустой"),
    ).toBeInTheDocument();
  });
});

describe("AdminSettingsPage процент предоплаты", () => {
  it("требует целое число в проценте предоплаты", async () => {
    const user = userEvent.setup();

    renderWithProviders(<AdminSettingsPage />);
    const percent = await screen.findByLabelText(/^Предоплата по умолчанию/);
    await user.clear(percent);
    await user.type(percent, "пять");
    await user.click(
      screen.getByRole("button", { name: "Сохранить настройки" }),
    );

    expect(screen.getByText("Процент — целое число")).toBeInTheDocument();
  });
});

describe("AdminSettingsPage без публичных настроек", () => {
  it("требует интервалы, если витрина их не отдала", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(`${BASE}/settings/public`, () =>
        HttpResponse.json({ message: "boom" }, { status: 500 }),
      ),
    );

    renderWithProviders(<AdminSettingsPage />);
    await user.click(
      await screen.findByRole("button", { name: "Сохранить настройки" }),
    );

    expect(screen.getByText("Интервалов от 1 до 20")).toBeInTheDocument();
  });
});
