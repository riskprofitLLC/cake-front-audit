import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import AdminDashboardPage from "./page";
import type { AdminOrderItem } from "@/lib/api/types";
import { mockAdminOrders } from "@/lib/mock/fixtures";
import { SEARCH_SCAN_LIMIT } from "@/components/admin/queries";
import { server } from "../../../test/mswServer";
import { renderWithProviders } from "../../../test/utils";

/** Дашборд кабинета продавца: загрузка, фильтры, поиск, пагинация и детали */

const BASE = "/api/v1";

// Заявки фикстур берём с текущей датой создания — выручка считается по месяцу
function fixture(overrides: Partial<AdminOrderItem>): AdminOrderItem {
  return { ...mockAdminOrders[0], ...overrides };
}

const doneNow = fixture({
  id: "o-done",
  number: 2001,
  status: "DONE",
  totalPrice: "4700.00",
  createdAt: new Date().toISOString(),
});
const confirmedNow = fixture({
  id: "o-confirmed",
  number: 2002,
  customerName: "Мария",
  status: "CONFIRMED",
  totalPrice: "5200.00",
  createdAt: new Date().toISOString(),
});

// Мок повторяет контракт: фильтр status и страницы page/limit на сервере
function serveOrders(items: AdminOrderItem[], total?: number) {
  server.use(
    http.get(`${BASE}/admin/orders`, ({ request }) => {
      const url = new URL(request.url);
      const status = url.searchParams.get("status");
      const pageNum = Number(url.searchParams.get("page") ?? "1");
      const limitNum = Number(url.searchParams.get("limit") ?? "10");
      const filtered = status
        ? items.filter((order) => order.status === status)
        : items;
      const start = (pageNum -  1) * limitNum;
      return HttpResponse.json({
        items: filtered.slice(start, start + limitNum),
        total: total ?? filtered.length,
      });
    }),
  );
}

describe("AdminDashboardPage загрузка", () => {
  it("показывает скелетоны пока заявки грузятся", () => {
    server.use(
      http.get(`${BASE}/admin/orders`, async () => {
        await new Promise<never>(() => {});
      }),
    );

    renderWithProviders(<AdminDashboardPage />);

    expect(document.querySelectorAll(".animate-pulse").length).toBeGreaterThan(
      0,
    );
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  });

  it("показывает ошибку загрузки вместо таблицы", async () => {
    server.use(
      http.get(`${BASE}/admin/orders`, () =>
        HttpResponse.json({ message: "boom" }, { status: 500 }),
      ),
    );

    renderWithProviders(<AdminDashboardPage />);

    expect(
      await screen.findByText("Не удалось загрузить заявки"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  });

  it("ошибка загрузки даёт повторный запрос", async () => {
    const user = userEvent.setup();
    let calls =  0;
    server.use(
      http.get(`${BASE}/admin/orders`, () => {
        calls +=  1;
        if (calls ===  1) {
          return HttpResponse.json({ message: "boom" }, { status: 500 });
        }
        return HttpResponse.json({ items: [doneNow], total:  1 });
      }),
    );

    renderWithProviders(<AdminDashboardPage />);
    await user.click(await screen.findByRole("button", { name: "Повторить" }));

    // Повтор перезапрашивает список — таблица появляется
    expect(await screen.findByText("№2001")).toBeInTheDocument();
    expect(calls).toBeGreaterThan(1);
  });
});

describe("AdminDashboardPage список", () => {
  it("рисует карточки статусов и выручку выполненных заявок месяца", async () => {
    serveOrders([doneNow, confirmedNow]);

    renderWithProviders(<AdminDashboardPage />);

    expect(await screen.findByText("№2001")).toBeInTheDocument();
    // В выручку месяца идёт только выполненная заявка этого месяца
    const revenueCard = screen.getByText("Выручка месяца").closest("div")!;
    expect(revenueCard).toHaveTextContent("4 700 ₽");
    expect(screen.getByRole("tab", { name: /^Новая/ })).toHaveTextContent("0");
    expect(screen.getByRole("tab", { name: /^Выполнена/ })).toHaveTextContent(
      "1",
    );
  });

  it("фильтрует список по вкладке статуса", async () => {
    const user = userEvent.setup();
    serveOrders([doneNow, confirmedNow]);

    renderWithProviders(<AdminDashboardPage />);
    expect(await screen.findByText("№2002")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /^Выполнена/ }));

    expect(screen.queryByText("№2002")).not.toBeInTheDocument();
    expect(screen.getByText("№2001")).toBeInTheDocument();
  });

  it("ищет заявки по номеру и имени клиента", async () => {
    const user = userEvent.setup();
    serveOrders([doneNow, confirmedNow]);

    renderWithProviders(<AdminDashboardPage />);
    const search = await screen.findByRole("searchbox", {
      name: "Поиск по номеру или имени",
    });

    await user.type(search, "2002");
    expect(screen.queryByText("№2001")).not.toBeInTheDocument();

    await user.clear(search);
    await user.type(search, "мария");
    expect(screen.getByText("№2002")).toBeInTheDocument();

    await user.clear(search);
    await user.type(search, "нет такой");
    expect(screen.getByText("Заявок не найдено")).toBeInTheDocument();
  });

  it("листает вторую страницу при большом списке", async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 12 }, (_, index) =>
      fixture({
        id: `o-${index}`,
        number: 3000 + index,
        customerName: `Клиент ${index}`,
        createdAt: new Date().toISOString(),
      }),
    );
    serveOrders(many);

    renderWithProviders(<AdminDashboardPage />);

    expect(await screen.findByText("Страница 1 из 2")).toBeInTheDocument();
    expect(screen.queryByText("№3010")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Вперёд/ }));

    expect(screen.getByText("Страница 2 из 2")).toBeInTheDocument();
    expect(screen.getByText("№3010")).toBeInTheDocument();
  });

  it("предупреждает, что список загружен одной страницей", async () => {
    serveOrders([doneNow], mockAdminOrders.length + 5);

    renderWithProviders(<AdminDashboardPage />);

    const warning = await screen.findByRole("status");
    expect(warning.textContent).toMatch(
      /Сводка, выручка и график считаются по загруженным заявкам: \d+ из \d+/,
    );
  });

  it("просит страницу и фильтр статуса у сервера, а не фильтрует всё на клиенте", async () => {
    const user = userEvent.setup();
    const searches: string[] = [];
    server.use(
      http.get(`${BASE}/admin/orders`, ({ request }) => {
        searches.push(new URL(request.url).search);
        return HttpResponse.json({ items: [doneNow], total:  1 });
      }),
    );

    renderWithProviders(<AdminDashboardPage />);
    await screen.findByText("№2001");

    // Первая загрузка: страница списка и отдельно сводка для KPI и графика
    expect(searches.some((search) => search.includes("page=1"))).toBe(true);
    expect(searches.some((search) => search.includes("limit=200"))).toBe(true);

    await user.click(screen.getByRole("tab", { name: /^Выполнена/ }));

    // Таб статуса уходит параметром контракта
    expect(searches.some((search) => search.includes("status=DONE"))).toBe(true);
  });
});

  it("предупреждает, что поиск идёт только по загруженному окну", async () => {
    const user = userEvent.setup();
    // Заявок больше окна поиска — фильтр на клиенте охватывает не все
    serveOrders([doneNow], SEARCH_SCAN_LIMIT +  50);

    renderWithProviders(<AdminDashboardPage />);
    const search = await screen.findByRole("searchbox", {
      name: "Поиск по номеру или имени",
    });
    await user.type(search, "2001");

    expect(
      await screen.findByText(new RegExp(`Поиск идёт по ${SEARCH_SCAN_LIMIT}`)),
    ).toBeInTheDocument();
  });

  it("без заявок объясняет, откуда они появятся", async () => {
    serveOrders([]);

    renderWithProviders(<AdminDashboardPage />);

    expect(await screen.findByText("Заявок пока нет")).toBeInTheDocument();
    expect(
      screen.getByText("Новые заявки из витрины появятся здесь автоматически."),
    ).toBeInTheDocument();
  });

describe("AdminDashboardPage действия", () => {
  it("открывает детали заявки и закрывает их", async () => {
    const user = userEvent.setup();
    serveOrders([doneNow]);

    renderWithProviders(<AdminDashboardPage />);
    await user.click(await screen.findByRole("button", { name: "Детали" }));

    const drawer = await screen.findByRole("dialog");
    expect(drawer).toHaveTextContent(`Заявка №${doneNow.number}`);

    await user.click(screen.getByRole("button", { name: "Закрыть" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("меняет статус заявки и обновляет список", async () => {
    const user = userEvent.setup();
    let requests = 0;
    server.use(
      http.get(`${BASE}/admin/orders`, () => {
        requests += 1;
        return HttpResponse.json({
          items: [confirmedNow],
          total: [confirmedNow].length,
        });
      }),
      http.patch(`${BASE}/admin/orders/:id`, async ({ request }) => {
        const body = (await request.json()) as { status?: string };
        return HttpResponse.json({ ...confirmedNow, ...body });
      }),
    );

    renderWithProviders(<AdminDashboardPage />);

    const select = await screen.findByRole("combobox", {
      name: "Статус заявки",
    });
    await user.selectOptions(select, "IN_PROGRESS");

    // Успешная смена статуса инвалидирует кеш — список уходит на перезапрос
    waitFor(() => expect(requests).toBeGreaterThan(1));
  });
});
