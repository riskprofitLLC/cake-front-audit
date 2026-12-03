import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import AdminProductsPage from "./page";
import { mockProducts } from "@/lib/mock/fixtures";
import { server } from "../../../../test/mswServer";
import { routerPush } from "../../../../test/nextNavigation";
import { renderWithProviders } from "../../../../test/utils";

/** Список товаров кабинета: загрузка, пустое состояние и отправка в архив */

// Принудительно открытый диалог даёт ветку «подтверждение без выбранного товара»
const forcedConfirm = vi.hoisted(() => ({ open: false }));

vi.mock("@/components/ui/ConfirmDialog", async () => {
  const actual = await vi.importActual<
    typeof import("@/components/ui/ConfirmDialog")
  >("@/components/ui/ConfirmDialog");
  return {
    ConfirmDialog(props: Parameters<typeof actual.ConfirmDialog>[0]) {
      if (!forcedConfirm.open) return <actual.ConfirmDialog {...props} />;
      return (
        <div>
          <button type="button" onClick={props.onCancel}>
            Отмена
          </button>
          <button type="button" onClick={props.onConfirm}>
            {props.confirmLabel}
          </button>
        </div>
      );
    },
  };
});

const BASE = "/api/v1";

function serveProducts(items: typeof mockProducts) {
  server.use(
    http.get(`${BASE}/admin/products`, () =>
      HttpResponse.json({ items, total: items.length }),
    ),
  );
}

describe("AdminProductsPage загрузка", () => {
  it("показывает скелетон пока товары грузятся", () => {
    server.use(
      http.get(`${BASE}/admin/products`, async () => {
        await new Promise<never>(() => {});
      }),
    );

    renderWithProviders(<AdminProductsPage />);

    expect(document.querySelectorAll(".animate-pulse").length).toBeGreaterThan(
      0,
    );
  });

  it("показывает ошибку загрузки вместо таблицы", async () => {
    server.use(
      http.get(`${BASE}/admin/products`, () =>
        HttpResponse.json({ message: "boom" }, { status: 500 }),
      ),
    );

    renderWithProviders(<AdminProductsPage />);

    expect(
      await screen.findByText("Не удалось загрузить товары"),
    ).toBeInTheDocument();
  });
});

describe("AdminProductsPage список", () => {
  it("показывает товары фикстур и ведёт к созданию нового", async () => {
    const user = userEvent.setup();
    serveProducts(mockProducts);

    renderWithProviders(<AdminProductsPage />);

    expect(await screen.findByText(mockProducts[0].title)).toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: "Новый торт" })[0]);

    expect(routerPush).toHaveBeenCalledWith("/admin/products/new");
  });

  it("на пустом списке предлагает добавить первый торт", async () => {
    serveProducts([]);

    renderWithProviders(<AdminProductsPage />);

    expect(await screen.findByText("Товаров пока нет")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Новый торт" })).toHaveAttribute(
      "href",
      "/admin/products/new",
    );
  });
});

describe("AdminProductsPage архив", () => {
  it("отправляет товар в архив после подтверждения", async () => {
    const user = userEvent.setup();
    let archived: string | null = null;
    serveProducts(mockProducts);
    server.use(
      http.delete(`${BASE}/admin/products/:id`, ({ params }) => {
        archived = String(params.id);
        return new HttpResponse(null, { status: 204 });
      }),
    );

    renderWithProviders(<AdminProductsPage />);
    const target = mockProducts[0];
    const row = (await screen.findByText(target.title)).closest("tr")!;
    await user.click(within(row).getByRole("button", { name: "В архив" }));

    // Диалог подтверждения называет товар его названием
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent(target.title);

    await user.click(within(dialog).getByRole("button", { name: "В архив" }));

    expect(
      await screen.findByText("Торт отправлен в архив"),
    ).toBeInTheDocument();
    expect(archived).toBe(target.id);
  });

  it("не архивирует товар при отмене диалога", async () => {
    const user = userEvent.setup();
    let calls = 0;
    serveProducts(mockProducts);
    server.use(
      http.delete(`${BASE}/admin/products/:id`, () => {
        calls += 1;
        return new HttpResponse(null, { status: 204 });
      }),
    );

    renderWithProviders(<AdminProductsPage />);
    const row = (await screen.findByText(mockProducts[0].title)).closest("tr")!;
    await user.click(within(row).getByRole("button", { name: "В архив" }));
    await user.click(screen.getByRole("button", { name: "Отмена" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(calls).toBe(0);
  });
});

describe("AdminProductsPage отправка в архив", () => {
  it("показывает состояние архивации на кнопке товара", async () => {
    const user = userEvent.setup();
    serveProducts(mockProducts);
    // Запрос удаления не отвечает — мутация остаётся в состоянии pending
    server.use(
      http.delete(`${BASE}/admin/products/:id`, async () => {
        await new Promise<never>(() => {});
      }),
    );

    renderWithProviders(<AdminProductsPage />);
    const row = (await screen.findByText(mockProducts[0].title)).closest("tr")!;
    await user.click(within(row).getByRole("button", { name: "В архив" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "В архив" }));

    // Пока удаление не ответило, кнопка товара заблокирована в состоянии архивации
    expect(
      within(row).getByRole("button", { name: "Архивируем…" }),
    ).toBeDisabled();
  });
});

describe("AdminProductsPage ошибка архивации", () => {
  it("сообщает тостом, что архив не удался", async () => {
    const user = userEvent.setup();
    serveProducts(mockProducts);
    server.use(
      http.delete(`${BASE}/admin/products/:id`, () =>
        HttpResponse.json({ message: "Нет прав" }, { status: 403 }),
      ),
    );

    renderWithProviders(<AdminProductsPage />);
    const row = (await screen.findByText(mockProducts[0].title)).closest("tr")!;
    await user.click(within(row).getByRole("button", { name: "В архив" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "В архив" }));

    expect(
      await screen.findByText("Не удалось отправить в архив"),
    ).toBeInTheDocument();
  });
});

describe("AdminProductsPage защитные ветки архивации", () => {
  it("подтверждение без выбранного товара не запускает архивацию", async () => {
    const user = userEvent.setup();
    let calls = 0;
    serveProducts([]);
    server.use(
      http.delete(`${BASE}/admin/products/:id`, () => {
        calls += 1;
        return new HttpResponse(null, { status: 204 });
      }),
    );

    forcedConfirm.open = true;
    try {
      renderWithProviders(<AdminProductsPage />);
      expect(await screen.findByText("Товаров пока нет")).toBeInTheDocument();

      // Диалог принудительно открыт при пустом выборе — подтверждение уходит в guard
      await user.click(screen.getByRole("button", { name: "В архив" }));

      expect(calls).toBe(0);
      expect(
        screen.queryByText("Торт отправлен в архив"),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByText("Не удалось отправить в архив"),
      ).not.toBeInTheDocument();
    } finally {
      forcedConfirm.open = false;
    }
  });

  it("архивация товара без идентификатора не блокирует его строку", async () => {
    const user = userEvent.setup();
    // Товар пришёл без id — мутация уходит с переменной undefined и висит на ответе
    server.use(
      http.get(`${BASE}/admin/products`, () =>
        HttpResponse.json({
          items: [{ ...mockProducts[0], id: undefined }],
          total: [mockProducts[0]].length,
        }),
      ),
    );
    server.use(
      http.delete(`${BASE}/admin/products/*`, async () => {
        await new Promise<never>(() => {});
      }),
    );

    renderWithProviders(<AdminProductsPage />);
    const row = (await screen.findByText(mockProducts[0].title)).closest("tr")!;
    await user.click(within(row).getByRole("button", { name: "В архив" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "В архив" }));

    // archivingId остаётся null — строка не переходит в состояние архивации
    expect(
      within(row).getByRole("button", { name: "В архив" }),
    ).toBeInTheDocument();
    expect(
      within(row).queryByRole("button", { name: "Архивируем…" }),
    ).not.toBeInTheDocument();
  });
});
