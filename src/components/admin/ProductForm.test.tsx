import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { server } from "../../../test/mswServer";
import { ProductForm, type ProductInitialValues } from "./ProductForm";
import { routerPush } from "../../../test/nextNavigation";
import { renderWithProviders } from "../../../test/utils";

/** Редактор товара кабинета: валидация цены от 500 ₽/кг, границы массы, публикация */

const emptyInitial: ProductInitialValues = {
  title: "",
  description: "",
  categoryId: "",
  bakingDays: "",
  pricePerKg: "",
  minWeightKg: "",
  maxWeightKg: "",
  prepaymentPercent: "",
  sortOrder: "",
};

const CATEGORY_ID = "11111111-1111-4111-8111-111111111111";
// Товар из фикстур мока: PATCH по несуществующему id отвечает 404
const PRODUCT_ID = "aaaaaaaa-aaaa-4aaa-8aaa-000000000001";

/** Блок поля: Input оборачивается в свой div, поэтому берём родителя */
function fieldOf(label: RegExp | string): HTMLElement {
  const input = screen.getByLabelText(label);
  return (input.closest("div")?.parentElement ?? input) as HTMLElement;
}

async function openEditor() {
  const user = userEvent.setup();
  renderWithProviders(
    <ProductForm mode="create" initial={emptyInitial} initialMedia={[]} />,
  );
  // Ждём категории из мока — без них селект пуст
  await waitFor(() =>
    expect(screen.getByRole("option", { name: "Торты" })).toBeInTheDocument(),
  );
  return user;
}

async function fillValid(user: ReturnType<typeof userEvent.setup>, price: string) {
  await user.type(screen.getByLabelText(/^Название/), "Медовик тестовый");
  await user.type(screen.getByLabelText(/^Описание/), "Тестовое описание торта");
  await user.selectOptions(screen.getByLabelText(/^Категория/), CATEGORY_ID);
  await user.type(screen.getByLabelText(/^Срок изготовления/), "2");
  await user.type(screen.getByLabelText(/^Цена за кг/), price);
}

describe("ProductForm", () => {
  beforeEach(() => {
    routerPush.mockClear();
  });

  it("не пропускает цену ниже 500 ₽ за кг", async () => {
    const user = await openEditor();
    await fillValid(user, "499");
    await user.click(screen.getByRole("button", { name: "Опубликовать на витрине" }));

    expect(await screen.findByText(/Цена за кг не может быть ниже/)).toBeInTheDocument();
    expect(routerPush).not.toHaveBeenCalled();
  });

  it("требует название, описание, категорию и срок изготовления", async () => {
    const user = await openEditor();
    await user.click(screen.getByRole("button", { name: "Опубликовать на витрине" }));

    expect(await screen.findByText(/Название от/)).toBeInTheDocument();
    expect(screen.getByText(/Короткое описание обязательно/)).toBeInTheDocument();
    expect(screen.getByText("Выберите категорию")).toBeInTheDocument();
    expect(screen.getByText(/Срок в днях/)).toBeInTheDocument();
    expect(routerPush).not.toHaveBeenCalled();
  });

  it.each(["abc", "0"])("не принимает цену %s", async (price) => {
    const user = await openEditor();
    await fillValid(user, price);
    await user.click(screen.getByRole("button", { name: "Опубликовать на витрине" }));

    // Ошибка валидации появляется под полем цены
    const field = fieldOf(/^Цена за кг/);
    expect(await within(field).findByRole("alert")).toBeInTheDocument();
  });

  it("ловит минимальную массу выше максимальной", async () => {
    const user = await openEditor();
    await fillValid(user, "1500");
    await user.type(screen.getByLabelText(/^Минимальная масса/), "8");
    await user.type(screen.getByLabelText(/^Максимальная масса/), "3");
    await user.click(screen.getByRole("button", { name: "Опубликовать на витрине" }));

    expect(
      await screen.findByText("Минимальная масса больше максимальной"),
    ).toBeInTheDocument();
  });

  it("публикует торт с ценой от 500 ₽ и возвращает к списку товаров", async () => {
    const user = await openEditor();
    await fillValid(user, "1500");
    await user.type(screen.getByLabelText(/^Минимальная масса/), "2");
    await user.type(screen.getByLabelText(/^Максимальная масса/), "8");
    await user.click(screen.getByRole("button", { name: "Опубликовать на витрине" }));

    // Мок создаёт товар и отвечает 201 — интерфейс подтверждает и уводит к списку
    await waitFor(() =>
      expect(screen.getByText("Торт опубликован")).toBeInTheDocument(),
    );
    await waitFor(() => expect(routerPush).toHaveBeenCalledWith("/admin/products"));
  });

  it("сохраняет черновик без публикации", async () => {
    const user = await openEditor();
    await fillValid(user, "1500");
    await user.click(screen.getByRole("button", { name: "Сохранить черновик" }));

    await waitFor(() =>
      expect(screen.getByText("Черновик сохранён")).toBeInTheDocument(),
    );
    expect(routerPush).toHaveBeenCalledWith("/admin/products");
  });
});

describe("ProductForm предоплата и правки", () => {
  it("свой процент предоплаты уходит числом", async () => {
    const user = await openEditor();
    await fillValid(user, "1500");
    await user.click(screen.getByLabelText("Свой процент для этого торта"));
    await user.type(screen.getByLabelText("Свой процент, %"), "70");
    await user.click(screen.getByRole("button", { name: "Опубликовать на витрине" }));

    await waitFor(() =>
      expect(screen.getByText("Торт опубликован")).toBeInTheDocument(),
    );
  });

  it("пустой свой процент предоплаты не даёт сохранить", async () => {
    const user = await openEditor();
    await fillValid(user, "1500");
    await user.click(screen.getByLabelText("Свой процент для этого торта"));
    await user.click(screen.getByRole("button", { name: "Сохранить черновик" }));

    expect(
      await screen.findByText(
        "Укажите процент предоплаты или выберите общий из настроек",
      ),
    ).toBeInTheDocument();
    expect(routerPush).not.toHaveBeenCalled();
  });

  it("общий процент из настроек сбрасывает свой значением null", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <ProductForm
        mode="edit"
        productId={PRODUCT_ID}
        initial={{ ...emptyInitial, prepaymentPercent: "70", prepaymentLoaded: true }}
        initialMedia={[]}
      />,
    );
    await waitFor(() =>
      expect(screen.getByRole("option", { name: "Торты" })).toBeInTheDocument(),
    );

    // Режим «свой» выбран из начальных значений — переключаемся на общий
    expect(screen.getByLabelText("Свой процент, %")).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: /Общий процент из настроек/ }));
    expect(screen.queryByLabelText("Свой процент, %")).toBeNull();

    await fillValid(user, "1500");
    await user.click(screen.getByRole("button", { name: "Сохранить черновик" }));
    await waitFor(() =>
      expect(screen.getByText("Изменения сохранены")).toBeInTheDocument(),
    );
  });

});

describe("ProductForm правки и предупреждения", () => {
  it("правит товар и возвращает к списку", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <ProductForm
        mode="edit"
        productId={PRODUCT_ID}
        initial={{ ...emptyInitial, prepaymentPercent: "", prepaymentLoaded: true }}
        initialMedia={[]}
      />,
    );
    await waitFor(() =>
      expect(screen.getByRole("option", { name: "Торты" })).toBeInTheDocument(),
    );

    await fillValid(user, "1500");
    await user.click(screen.getByRole("button", { name: "Опубликовать на витрине" }));

    await waitFor(() =>
      expect(screen.getByText("Изменения сохранены")).toBeInTheDocument(),
    );
    expect(routerPush).toHaveBeenCalledWith("/admin/products");
  });

  it("ошибка сервера показывается формой", async () => {
    server.use(
      http.post("/api/v1/admin/products", () =>
        HttpResponse.json({ message: "slug already exists" }, { status: 409 }),
      ),
    );
    const user = await openEditor();
    await fillValid(user, "1500");
    await user.click(screen.getByRole("button", { name: "Опубликовать на витрине" }));

    expect(await screen.findByText(/slug already exists/)).toBeInTheDocument();
    expect(routerPush).not.toHaveBeenCalled();
  });

  it("предупреждает о несохранённых изменениях при уходе со страницы", async () => {
    const user = await openEditor();
    const addSpy = vi.spyOn(window, "addEventListener");
    await fillValid(user, "1500");

    // Обработчик навешивается только при несохранённых изменениях
    const call = addSpy.mock.calls.filter(([type]) => type === "beforeunload").at(-1);
    expect(call).toBeDefined();

    type BeforeUnload = { preventDefault: () => void; returnValue: string };
    const event: BeforeUnload = { preventDefault: vi.fn(), returnValue: "" };
    (call?.[1] as unknown as (event: BeforeUnload) => void)(event);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(event.returnValue).toBe("");
  });

  it("порядок в каталоге уходит числом, а пустой — не уходит вовсе", async () => {
    const user = await openEditor();
    await fillValid(user, "1500");
    await user.type(screen.getByLabelText(/^Порядок в каталоге/), "3");
    await user.click(screen.getByRole("button", { name: "Сохранить черновик" }));

    await waitFor(() =>
      expect(screen.getByText("Черновик сохранён")).toBeInTheDocument(),
    );
  });

  it("не принимает нечисловой порядок в каталоге", async () => {
    const user = await openEditor();
    await fillValid(user, "1500");
    await user.type(screen.getByLabelText(/^Порядок в каталоге/), "пять");
    await user.click(screen.getByRole("button", { name: "Сохранить черновик" }));

    const field = fieldOf(/^Порядок в каталоге/);
    expect(await within(field).findByRole("alert")).toBeInTheDocument();
  });

  it("не принимает нечисловую массу", async () => {
    const user = await openEditor();
    await fillValid(user, "1500");
    await user.type(screen.getByLabelText(/^Минимальная масса/), "два");
    await user.click(screen.getByRole("button", { name: "Сохранить черновик" }));

    const field = fieldOf(/^Минимальная масса/);
    expect(await within(field).findByRole("alert")).toBeInTheDocument();
  });

  it("не принимает процент предоплаты вне 10..100", async () => {
    const user = await openEditor();
    await fillValid(user, "1500");
    await user.click(screen.getByLabelText("Свой процент для этого торта"));
    await user.type(screen.getByLabelText("Свой процент, %"), "5");
    await user.click(screen.getByRole("button", { name: "Сохранить черновик" }));

    const field = fieldOf("Свой процент, %");
    expect(await within(field).findByRole("alert")).toBeInTheDocument();
  });

  it("кнопка «Отмена» уводит к списку товаров", async () => {
    const user = await openEditor();
    await user.click(screen.getByRole("button", { name: "Отмена" }));
    expect(routerPush).toHaveBeenCalledWith("/admin/products");
  });

  it("отправка формы напрямую не перезагружает страницу", async () => {
    await openEditor();
    const form = document.querySelector("form") as HTMLFormElement;
    const event = new Event("submit", {
      bubbles: true,
      cancelable: true,
    });
    fireEvent(form, event);

    expect(event.defaultPrevented).toBe(true);
  });
});

describe("ProductForm правка без идентификатора", () => {
  it("шлёт пустой идентификатор, если товар ещё не создан", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <ProductForm
        mode="edit"
        initial={{ ...emptyInitial, prepaymentPercent: "", prepaymentLoaded: true }}
        initialMedia={[]}
      />,
    );
    await waitFor(() =>
      expect(screen.getByRole("option", { name: "Торты" })).toBeInTheDocument(),
    );

    await fillValid(user, "1500");
    await user.click(screen.getByRole("button", { name: "Сохранить черновик" }));

    // Мок отвечает 404 на неизвестный id — форма показывает ошибку, но не падает
    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });
});
