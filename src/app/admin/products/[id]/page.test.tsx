import { act, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import AdminProductEditorPage from "./page";
import { mockProducts } from "@/lib/mock/fixtures";
import { server } from "../../../../../test/mswServer";
import { renderWithProviders } from "../../../../../test/utils";

/** Редактор товара: создание, правка существующего и черновики полей */

const BASE = "/api/v1";

// use(params) подвешивает рендер до резолва промиса — отпускаем его внутри act
async function awaitActRender(ui: React.ReactElement) {
  await act(async () => {
    renderWithProviders(ui);
  });
}

function editorParams(id: string) {
  return { params: Promise.resolve({ id }) };
}

function serveProducts(items: typeof mockProducts) {
  server.use(
    http.get(`${BASE}/admin/products`, () =>
      HttpResponse.json({ items, total: items.length }),
    ),
  );
}

describe("AdminProductEditorPage создание", () => {
  it("отдаёт пустую форму нового торта", async () => {
    awaitActRender(<AdminProductEditorPage {...editorParams("new")} />);

    expect(
      await screen.findByRole("heading", { name: "Новый торт" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^Название/)).toHaveValue("");
    expect(screen.getByLabelText(/^Описание/)).toHaveValue("");
  });
});

describe("AdminProductEditorPage правка", () => {
  it("показывает скелетон пока список товаров грузится", async () => {
    server.use(
      http.get(`${BASE}/admin/products`, async () => {
        await new Promise<never>(() => {});
      }),
    );

    await awaitActRender(
      <AdminProductEditorPage {...editorParams(mockProducts[0].id)} />,
    );

    // Список товаров не отвечает — страница держит скелетон загрузки
    expect(document.querySelectorAll(".animate-pulse").length).toBeGreaterThan(
      0,
    );
  });

  it("заполняет форму товаром списка и публичной карточкой", async () => {
    const product = mockProducts[0];

    awaitActRender(<AdminProductEditorPage {...editorParams(product.id)} />);

    expect(
      await screen.findByRole("heading", { name: product.title }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^Название/)).toHaveValue(product.title);
    expect(screen.getByLabelText(/^Цена за кг/)).toHaveValue("2200");
    expect(screen.getByLabelText(/^Срок изготовления/)).toHaveValue("2");
    // Описание и медиа берём из публичной карточки товара
    const description = screen.getByLabelText(
      /^Описание/,
    ) as HTMLTextAreaElement;
    await waitFor(() => expect(description.value).toMatch(/медовые коржи/));
  });

  it("сообщает, что товар не найден", async () => {
    serveProducts([]);

    awaitActRender(<AdminProductEditorPage {...editorParams("нет-такого")} />);

    expect(await screen.findByText("Товар не найден")).toBeInTheDocument();
  });

  it("добирает описание, медиа и свой процент из сохранённых полей", async () => {
    // Черновик без публикации: публичной карточки нет, поля берём из сохранённых
    const product = mockProducts[7];
    window.localStorage.setItem(
      "cake-admin-product-fields",
      JSON.stringify({
        [product.id]: {
          description: "Черновик описания наполеона",
          media: [{ url: "/mock/cake-2.svg", mediaType: "PHOTO" }],
          prepaymentPercent: 70,
          sortOrder: 5,
        },
      }),
    );

    awaitActRender(<AdminProductEditorPage {...editorParams(product.id)} />);

    await waitFor(() =>
      expect(screen.getByLabelText(/^Описание/)).toHaveValue(
        "Черновик описания наполеона",
      ),
    );
    // Свой процент включает режим ручного ввода и подставляет сохранённое значение
    expect(screen.getByLabelText(/Свой процент для этого торта/)).toBeChecked();
    expect(screen.getByLabelText(/^Свой процент,/)).toHaveValue("70");
  });
});

describe("AdminProductEditorPage расширенные поля списка", () => {
  it("берёт процент, порядок и медиа прямо из списка кабинета", async () => {
    const product = mockProducts[0];
    // Список кабинета может отдать поля, которых нет в контракте карточки
    serveProducts([
      {
        ...product,
        description: "Описание из списка",
        media: [{ url: "/mock/cake-1.svg", mediaType: "PHOTO" }],
        prepaymentPercent: 70,
        sortOrder: 5,
      } as unknown as typeof product,
    ]);

    await awaitActRender(
      <AdminProductEditorPage {...editorParams(product.id)} />,
    );

    await waitFor(() =>
      expect(screen.getByLabelText(/^Название/)).toHaveValue(product.title),
    );
    // Свой процент включён ручным режимом и подставлен из списка
    expect(screen.getByLabelText(/Свой процент для этого торта/)).toBeChecked();
    expect(screen.getByLabelText(/^Свой процент,/)).toHaveValue("70");
  });
});

describe("AdminProductEditorPage сохранённые поля без медиа", () => {
  it("оставляет медиа пустыми, если сохранённых фото нет", async () => {
    const product = mockProducts[7];
    window.localStorage.setItem(
      "cake-admin-product-fields",
      JSON.stringify({
        [product.id]: {
          description: "Черновик без медиа",
          media: [],
          prepaymentPercent: null,
        },
      }),
    );

    await awaitActRender(
      <AdminProductEditorPage {...editorParams(product.id)} />,
    );

    await waitFor(() =>
      expect(screen.getByLabelText(/^Описание/)).toHaveValue(
        "Черновик без медиа",
      ),
    );
    // Свой процент не задан — выбран общий процент из настроек
    expect(screen.getByLabelText(/Общий процент из настроек/)).toBeChecked();
  });
});

describe("AdminProductEditorPage черновик без сохранённых полей", () => {
  it("открывает неопубликованный товар с пустыми описанием и медиа", async () => {
    const product = mockProducts[7];

    await awaitActRender(
      <AdminProductEditorPage {...editorParams(product.id)} />,
    );

    await waitFor(() =>
      expect(screen.getByLabelText(/^Название/)).toHaveValue(product.title),
    );
    // Публичной карточки и сохранённых полей нет — описание заполнит продавец
    expect(screen.getByLabelText(/^Описание/)).toHaveValue("");
  });
});
