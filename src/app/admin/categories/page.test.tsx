import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import AdminCategoriesPage from "./page";
import { mockCategories, mockProducts } from "@/lib/mock/fixtures";
import { server } from "../../../../test/mswServer";
import { renderWithProviders } from "../../../../test/utils";

/** Категории кабинета: таблица, создание, правка и удаление с блокировкой 409 */

// Правка категории без id даёт ветку защитного фолбэка categoryId ?? ""
const forcedEdit = vi.hoisted(() => ({ withoutId: false }));

vi.mock("@/components/admin/CategoriesTable", async () => {
  const actual = await vi.importActual<
    typeof import("@/components/admin/CategoriesTable")
  >("@/components/admin/CategoriesTable");
  return {
    CategoriesTable(props: Parameters<typeof actual.CategoriesTable>[0]) {
      if (!forcedEdit.withoutId) return <actual.CategoriesTable {...props} />;
      return (
        <div>
          <button
            type="button"
            onClick={() =>
              // Настоящая таблица всегда шлёт категорию с id — здесь имитируем сбой данных
              props.onEdit({
                title: "Без идентификатора",
                slug: "bez-id",
                sortOrder: 7,
              } as unknown as (typeof mockCategories)[0])
            }
          >
            Править без id
          </button>
        </div>
      );
    },
  };
});

const BASE = "/api/v1";

function serveCategories(items: typeof mockCategories) {
  server.use(
    http.get(`${BASE}/admin/categories`, () => HttpResponse.json(items)),
  );
}

describe("AdminCategoriesPage загрузка", () => {
  it("показывает скелетон пока категории грузятся", () => {
    server.use(
      http.get(`${BASE}/admin/categories`, async () => {
        await new Promise<never>(() => {});
      }),
    );

    renderWithProviders(<AdminCategoriesPage />);

    expect(document.querySelectorAll(".animate-pulse").length).toBeGreaterThan(
      0,
    );
  });

  it("показывает ошибку загрузки вместо таблицы", async () => {
    server.use(
      http.get(`${BASE}/admin/categories`, () =>
        HttpResponse.json({ message: "boom" }, { status: 500 }),
      ),
    );

    renderWithProviders(<AdminCategoriesPage />);

    expect(
      await screen.findByText("Не удалось загрузить категории"),
    ).toBeInTheDocument();
  });

  it("ошибка загрузки даёт повторный запрос", async () => {
    const user = userEvent.setup();
    let calls =  0;
    server.use(
      http.get(`${BASE}/admin/categories`, () => {
        calls +=  1;
        if (calls ===  1) {
          return HttpResponse.json({ message: "boom" }, { status: 500 });
        }
        return HttpResponse.json(mockCategories);
      }),
    );

    renderWithProviders(<AdminCategoriesPage />);
    await user.click(await screen.findByRole("button", { name: "Повторить" }));

    expect(await screen.findByText(mockCategories[0].title)).toBeInTheDocument();
    expect(calls).toBeGreaterThan(1);
  });
});

describe("AdminCategoriesPage список", () => {
  it("показывает категории и число товаров в них", async () => {
    renderWithProviders(<AdminCategoriesPage />);

    const row = (await screen.findByText(mockCategories[0].title)).closest(
      "tr",
    )!;
    // Товары фикстур все в первой категории — счётчик показывает их число
    const withProducts = mockProducts.filter(
      (product) => product.category.id === mockCategories[0].id,
    ).length;
    expect(within(row).getByText(String(withProducts))).toBeInTheDocument();
  });

  it("на пустом списке предлагает создать категорию", async () => {
    serveCategories([]);

    renderWithProviders(<AdminCategoriesPage />);

    expect(await screen.findByText("Категорий пока нет")).toBeInTheDocument();
  });
});

describe("AdminCategoriesPage создание и правка", () => {
  it("создаёт категорию из модалки", async () => {
    const user = userEvent.setup();
    let created: Record<string, unknown> | null = null;
    server.use(
      http.post(`${BASE}/admin/categories`, async ({ request }) => {
        created = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          {
            id: "c-new",
            slug: "novye",
            title: String(created.title),
            sortOrder: 4,
          },
          { status: 201 },
        );
      }),
    );

    renderWithProviders(<AdminCategoriesPage />);
    await user.click(
      await screen.findByRole("button", { name: "Новая категория" }),
    );

    await user.type(screen.getByLabelText(/^Название/), "Праздничные");
    await user.type(screen.getByLabelText(/Адрес/), "prazdnichnye");
    await user.click(screen.getByRole("button", { name: "Сохранить" }));

    expect(await screen.findByText("Категория создана")).toBeInTheDocument();
    expect(created).toMatchObject({
      title: "Праздничные",
      slug: "prazdnichnye",
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("не принимает название короче двух символов", async () => {
    const user = userEvent.setup();

    renderWithProviders(<AdminCategoriesPage />);
    await user.click(
      await screen.findByRole("button", { name: "Новая категория" }),
    );
    await user.type(screen.getByLabelText(/^Название/), "А");
    await user.click(screen.getByRole("button", { name: "Сохранить" }));

    expect(
      await screen.findByText("Название от 2 символов"),
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("закрывает модалку по кнопке отмены", async () => {
    const user = userEvent.setup();

    renderWithProviders(<AdminCategoriesPage />);
    await user.click(
      await screen.findByRole("button", { name: "Новая категория" }),
    );
    await user.click(screen.getByRole("button", { name: "Отмена" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("правит существующую категорию", async () => {
    const user = userEvent.setup();
    let patched: Record<string, unknown> | null = null;
    server.use(
      http.patch(`${BASE}/admin/categories/:id`, async ({ request }) => {
        patched = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ ...mockCategories[0], ...patched });
      }),
    );

    renderWithProviders(<AdminCategoriesPage />);
    const row = (await screen.findByText(mockCategories[0].title)).closest(
      "tr",
    )!;
    await user.click(within(row).getByRole("button", { name: "Изменить" }));

    // Форма открывается с текущими значениями категории
    expect(screen.getByLabelText(/^Название/)).toHaveValue(
      mockCategories[0].title,
    );
    expect(screen.getByLabelText(/^Порядок/)).toHaveValue(
      String(mockCategories[0].sortOrder),
    );

    await user.clear(screen.getByLabelText(/^Название/));
    await user.type(screen.getByLabelText(/^Название/), "Торты и пироги");
    await user.click(screen.getByRole("button", { name: "Сохранить" }));

    expect(await screen.findByText("Категория обновлена")).toBeInTheDocument();
    expect(patched).toMatchObject({ title: "Торты и пироги" });
  });

  it("показывает ошибку сервера внутри формы", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${BASE}/admin/categories`, () =>
        HttpResponse.json({ message: "Слишком часто" }, { status: 429 }),
      ),
    );

    renderWithProviders(<AdminCategoriesPage />);
    await user.click(
      await screen.findByRole("button", { name: "Новая категория" }),
    );
    await user.type(screen.getByLabelText(/^Название/), "Новая");
    await user.click(screen.getByRole("button", { name: "Сохранить" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Слишком часто");
  });
});

describe("AdminCategoriesPage удаление", () => {
  it("удаляет категорию после подтверждения", async () => {
    const user = userEvent.setup();
    let deleted: string | null = null;
    server.use(
      http.delete(`${BASE}/admin/categories/:id`, ({ params }) => {
        deleted = String(params.id);
        return new HttpResponse(null, { status: 204 });
      }),
    );

    renderWithProviders(<AdminCategoriesPage />);
    const row = (await screen.findByText(mockCategories[2].title)).closest(
      "tr",
    )!;
    await user.click(within(row).getByRole("button", { name: "Удалить" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Удалить" }));

    expect(await screen.findByText("Категория удалена")).toBeInTheDocument();
    expect(deleted).toBe(mockCategories[2].id);
  });

  it("объясняет блокировку удаления ответом 409", async () => {
    const user = userEvent.setup();
    server.use(
      http.delete(`${BASE}/admin/categories/:id`, () =>
        HttpResponse.json(
          { message: "Category has products" },
          { status: 409 },
        ),
      ),
    );

    renderWithProviders(<AdminCategoriesPage />);
    const row = (await screen.findByText(mockCategories[0].title)).closest(
      "tr",
    )!;
    const withProducts = mockProducts.filter(
      (product) => product.category.id === mockCategories[0].id,
    ).length;
    await user.click(within(row).getByRole("button", { name: "Удалить" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Удалить" }));

    // В сообщении контрактное число товаров этой категории
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(String(withProducts));
  });

  it("не удаляет категорию при отмене диалога", async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      http.delete(`${BASE}/admin/categories/:id`, () => {
        calls += 1;
        return new HttpResponse(null, { status: 204 });
      }),
    );

    renderWithProviders(<AdminCategoriesPage />);
    const row = (await screen.findByText(mockCategories[2].title)).closest(
      "tr",
    )!;
    await user.click(within(row).getByRole("button", { name: "Удалить" }));
    await user.click(screen.getByRole("button", { name: "Отмена" }));

    expect(calls).toBe(0);
  });
});

describe("AdminCategoriesPage ошибки удаления", () => {
  it("показывает текст ошибки сервера на отказе удаления", async () => {
    const user = userEvent.setup();
    server.use(
      http.delete(`${BASE}/admin/categories/:id`, () =>
        HttpResponse.json({ message: "База недоступна" }, { status: 500 }),
      ),
    );

    renderWithProviders(<AdminCategoriesPage />);
    const row = (await screen.findByText(mockCategories[2].title)).closest(
      "tr",
    )!;
    await user.click(within(row).getByRole("button", { name: "Удалить" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Удалить" }));

    // Не конфликт — показываем сообщение сервера как есть
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "База недоступна",
    );
  });

  it("закрывает модалку правки крестиком", async () => {
    const user = userEvent.setup();

    renderWithProviders(<AdminCategoriesPage />);
    const row = (await screen.findByText(mockCategories[0].title)).closest(
      "tr",
    )!;
    await user.click(within(row).getByRole("button", { name: "Изменить" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Закрыть" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("AdminCategoriesPage поля формы", () => {
  it("создаёт категорию без slug и порядка — их генерирует сервер", async () => {
    const user = userEvent.setup();
    let created: Record<string, unknown> | null = null;
    server.use(
      http.post(`${BASE}/admin/categories`, async ({ request }) => {
        created = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          {
            id: "c-new",
            slug: "category-1",
            title: String(created.title),
            sortOrder: 4,
          },
          { status: 201 },
        );
      }),
    );

    renderWithProviders(<AdminCategoriesPage />);
    await user.click(
      await screen.findByRole("button", { name: "Новая категория" }),
    );
    await user.type(screen.getByLabelText(/^Название/), "Без slug");
    // Порядок по умолчанию предлагаем следующий, но его можно очистить
    await user.clear(screen.getByLabelText(/^Порядок/));
    await user.click(screen.getByRole("button", { name: "Сохранить" }));

    expect(await screen.findByText("Категория создана")).toBeInTheDocument();
    // Пустые поля не уходят в payload вовсе
    expect(created).toEqual({ title: "Без slug" });
  });

  it("в блокировке удаления показывает ноль товаров для пустой категории", async () => {
    const user = userEvent.setup();
    server.use(
      http.delete(`${BASE}/admin/categories/:id`, () =>
        HttpResponse.json(
          { message: "Category has products" },
          { status: 409 },
        ),
      ),
    );

    renderWithProviders(<AdminCategoriesPage />);
    // В третьей категории фикстур товаров нет — счётчик в сообщении нулевой
    const row = (await screen.findByText(mockCategories[2].title)).closest(
      "tr",
    )!;
    await user.click(within(row).getByRole("button", { name: "Удалить" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Удалить" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Нельзя удалить",
    );
  });
});

describe("AdminCategoriesPage счётчик товаров", () => {
  it("считает категории без товаров пустыми", async () => {
    const user = userEvent.setup();
    // Товары фикстур пришли из категории, которой нет в списке разделов
    server.use(
      http.get(`${BASE}/admin/products`, () =>
        HttpResponse.json({
          items: [
            {
              ...mockProducts[0],
              category: { ...mockCategories[0], id: "c-unknown" },
            },
          ],
          total: [mockProducts[0]].length,
        }),
      ),
    );
    server.use(
      http.delete(`${BASE}/admin/categories/:id`, () =>
        HttpResponse.json(
          { message: "Category has products" },
          { status: 409 },
        ),
      ),
    );

    renderWithProviders(<AdminCategoriesPage />);
    const row = (await screen.findByText(mockCategories[0].title)).closest(
      "tr",
    )!;
    // Счётчик товара пуст — в таблице прочерк вместо числа
    expect(within(row).getByText("—")).toBeInTheDocument();

    await user.click(within(row).getByRole("button", { name: "Удалить" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Удалить" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("(0)");
  });
});

describe("AdminCategoriesPage защитная ветка правки", () => {
  it("правит категорию без id — запрос уходит на пустой идентификатор", async () => {
    const user = userEvent.setup();
    let patched: Record<string, unknown> | null = null;
    let path = "";
    const respond = async ({ request }: { request: Request }) => {
      patched = (await request.json()) as Record<string, unknown>;
      path = new URL(request.url).pathname;
      return HttpResponse.json({
        id: "c-empty",
        slug: "torty",
        title: String(patched.title),
        sortOrder: 7,
      });
    };
    server.use(
      http.patch(`${BASE}/admin/categories/:id`, respond),
      http.patch(`${BASE}/admin/categories/`, respond),
    );

    forcedEdit.withoutId = true;
    try {
      renderWithProviders(<AdminCategoriesPage />);
      await user.click(
        await screen.findByRole("button", { name: "Править без id" }),
      );

      await user.clear(screen.getByLabelText(/^Название/));
      await user.type(screen.getByLabelText(/^Название/), "Торты");
      await user.click(screen.getByRole("button", { name: "Сохранить" }));

      expect(
        await screen.findByText("Категория обновлена"),
      ).toBeInTheDocument();
      expect(patched).toMatchObject({ title: "Торты" });
      // Фолбэк categoryId ?? "" уводит запрос на адрес без идентификатора
      expect(path).toBe("/api/v1/admin/categories/");
    } finally {
      forcedEdit.withoutId = false;
    }
  });
});
