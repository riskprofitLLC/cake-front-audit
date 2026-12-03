import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "../../../../test/mswServer";
import { ProductView } from "./ProductView";
import { useCartStore } from "@/store/cart";
import { renderWithProviders } from "../../../../test/utils";

/** Карточка товара: пересчёт цены, границы массы, добавление в корзину */

// Медовик: 2200 ₽/кг, границы 2..8 кг
async function openProduct(slug = "medovik") {
  const user = userEvent.setup();
  renderWithProviders(<ProductView slug={slug} />);
  await waitFor(() =>
    expect(screen.getByRole("heading", { level: 1, name: "Медовик классический" })).toBeInTheDocument(),
  );
  return user;
}

const weightInput = () => screen.getByLabelText(/Масса торта/);
const total = () => screen.getByText(/Итого за выбранную массу/).parentElement;
// Блок «массу выбираете вы» — единственное место с ценой за кг вне карточек «Похожих»
const pricePerKgBlock = () => screen.getByText("массу выбираете вы").parentElement;

describe("ProductView", () => {
  it("стартует с минимальной массы и считает цену за кг × масса", async () => {
    await openProduct();
    expect((weightInput() as HTMLInputElement).value).toBe("2");
    expect(total()).toHaveTextContent("4 400 ₽"); // 2200 × 2
    expect(pricePerKgBlock()).toHaveTextContent("2 200 ₽/кг");
  });

  it("пересчитывает итог при ручном вводе массы", async () => {
    await openProduct();
    fireEvent.change(weightInput(), { target: { value: "3.5" } });
    await waitFor(() => expect(total()).toHaveTextContent("7 700 ₽"));
    expect((weightInput() as HTMLInputElement).value).toBe("3.5");
  });

  it("шагает кнопками ±0.5 кг и блокируется на границах min/max", async () => {
    const user = await openProduct();

    // На минимуме кнопка «меньше» недоступна
    expect(screen.getByRole("button", { name: "Уменьшить массу" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Увеличить массу" }));
    await waitFor(() => expect((weightInput() as HTMLInputElement).value).toBe("2.5"));
    expect(total()).toHaveTextContent("5 500 ₽");

    // Запредельная масса зажимается до максимума товара (8 кг)
    fireEvent.change(weightInput(), { target: { value: "100" } });
    await waitFor(() => expect((weightInput() as HTMLInputElement).value).toBe("8"));
    expect(total()).toHaveTextContent("17 600 ₽");
    expect(screen.getByRole("button", { name: "Увеличить массу" })).toBeDisabled();

    // Ниже минимума — тоже зажим (2 кг)
    fireEvent.change(weightInput(), { target: { value: "0.1" } });
    await waitFor(() => expect((weightInput() as HTMLInputElement).value).toBe("2"));
  });

  it("добавляет торт в корзину с выбранной массой и открывает drawer", async () => {
    const user = await openProduct();
    fireEvent.change(weightInput(), { target: { value: "4" } });
    await waitFor(() => expect(total()).toHaveTextContent("8 800 ₽"));

    await user.click(screen.getByRole("button", { name: "В корзину" }));

    const items = useCartStore.getState().items;
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      productId: mockMedovikId,
      slug: "medovik",
      title: "Медовик классический",
      pricePerKg: "2200.00",
      weightKg: 4,
    });

    // Тост подтверждения и открытая корзина с суммой позиции
    expect(screen.getByText("Торт добавлен в корзину")).toBeInTheDocument();
    const dialog = screen.getByRole("dialog", { name: "Корзина" });
    expect(within(dialog).getByText("Медовик классический")).toBeInTheDocument();
    expect(within(dialog).getByText("8 800 ₽")).toBeInTheDocument();
  });

  it("показывает пустое состояние для неопубликованного или отсутствующего товара", async () => {
    renderWithProviders(<ProductView slug="нет-такого-торта" />);
    await waitFor(() =>
      expect(screen.getByText("Торт не найден")).toBeInTheDocument(),
    );
  });
});

// id товара из фикстур мока (mockProducts[0])
const mockMedovikId = "aaaaaaaa-aaaa-4aaa-8aaa-000000000001";
describe("ProductView границы массы и корзина", () => {
  it("товар без границ массы стартует с двух килограммов", async () => {
    server.use(
      http.get("/api/v1/products/:slug", () =>
        HttpResponse.json({
          id: "p-9",
          slug: "tort-bez-granic",
          title: "Торт без границ",
          description: "Описание торта без границ массы",
          category: { id: "c-1", slug: "torty", title: "Торты" },
          bakingDays: 2,
          pricePerKg: "2000.00",
          minWeightKg: null,
          maxWeightKg: null,
          isPublished: true,
          archived: false,
          media: [],
          reviews: [],
        }),
      ),
    );
    renderWithProviders(<ProductView slug="tort-bez-granic" />);

    await waitFor(() =>
      expect(
        screen.getByRole("heading", { level: 1, name: "Торт без границ" }),
      ).toBeInTheDocument(),
    );
    // Стартовая масса — типовые 2 кг, подсказка без диапазона
    expect((screen.getByLabelText(/Масса торта/) as HTMLInputElement).value).toBe("2");
    expect(screen.getByText("Шаг 0.5 кг")).toBeInTheDocument();
  });

  it("товар только с максимальной массой стартует с неё", async () => {
    server.use(
      http.get("/api/v1/products/:slug", () =>
        HttpResponse.json({
          id: "p-10",
          slug: "tort-s-maksimumom",
          title: "Торт с максимумом",
          description: "Описание торта только с максимальной массой",
          category: { id: "c-1", slug: "torty", title: "Торты" },
          bakingDays: 2,
          pricePerKg: "2000.00",
          minWeightKg: null,
          maxWeightKg: "6.00",
          isPublished: true,
          archived: false,
          media: [],
          reviews: [],
        }),
      ),
    );
    renderWithProviders(<ProductView slug="tort-s-maksimumom" />);

    await waitFor(() =>
      expect(
        screen.getByRole("heading", { level: 1, name: "Торт с максимумом" }),
      ).toBeInTheDocument(),
    );
    expect((screen.getByLabelText(/Масса торта/) as HTMLInputElement).value).toBe("6");
  });

  it("корзина закрывается крестиком диалога", async () => {
    const user = await openProduct();
    await user.click(screen.getByRole("button", { name: /В корзину/ }));
    expect(await screen.findByRole("dialog", { name: "Корзина" })).toBeInTheDocument();

await user.click(screen.getByRole("button", { name: "Закрыть" }));
await waitFor(() =>
expect(screen.queryByRole("dialog", { name: "Корзина" })).toBeNull(),
);
});
});
