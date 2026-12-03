import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { CartDrawer } from "./CartDrawer";
import { cartCakesTotal, useCartStore, type CartItem } from "@/store/cart";
import { renderWithProviders } from "../../../test/utils";

/** Корзина: правка массы шагом 0.5 кг в границах товара, удаление и пересчёт суммы */

// Медовик из фикстур мока: 2200 ₽/кг, границы 2..8 кг
const medovik: CartItem = {
  productId: "aaaaaaaa-aaaa-4aaa-8aaa-000000000001",
  slug: "medovik",
  title: "Медовик классический",
  pricePerKg: "2200.00",
  weightKg: 2,
};

// Капкейки: 1900 ₽/кг, границы 1..5 кг
const cupcakes: CartItem = {
  productId: "aaaaaaaa-aaaa-4aaa-8aaa-000000000005",
  slug: "kapkejki-assorti",
  title: "Капкейки ассорти",
  pricePerKg: "1900.00",
  weightKg: 1,
};

const drawer = () => screen.getByRole("dialog", { name: "Корзина" });
const rowOf = (title: string) =>
  screen.getByText(title).closest("li") as HTMLElement;

async function openDrawer() {
  const user = userEvent.setup();
  renderWithProviders(<CartDrawer open onClose={() => {}} />);
  await waitFor(() =>
    expect(within(drawer()).getByText("Медовик классический")).toBeInTheDocument(),
  );
  return user;
}

describe("CartDrawer", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [medovik] });
  });

  it("показывает состав и сумму тортов без доставки", async () => {
    await openDrawer();
    const row = rowOf("Медовик классический");
    expect(row).toHaveTextContent("2.0 кг");
    expect(row).toHaveTextContent("4 400 ₽");
    expect(within(drawer()).getByText("Торты")).toBeInTheDocument();
    expect(cartCakesTotal(useCartStore.getState().items)).toBe(4400);
  });

  it("меняет массу шагом 0.5 кг и пересчитывает позицию и сумму", async () => {
    const user = await openDrawer();

    await user.click(screen.getByRole("button", { name: "Увеличить массу Медовик классический" }));
    await waitFor(() =>
      expect(useCartStore.getState().items[0].weightKg).toBe(2.5),
    );
    expect(rowOf("Медовик классический")).toHaveTextContent("5 500 ₽");

    await user.click(screen.getByRole("button", { name: "Уменьшить массу Медовик классический" }));
    await waitFor(() =>
      expect(useCartStore.getState().items[0].weightKg).toBe(2),
    );
    // На минимуме товара кнопка «меньше» гаснет
    expect(screen.getByRole("button", { name: "Уменьшить массу Медовик классический" })).toBeDisabled();
  });

  it("не пускает массу выше максимума товара", async () => {
    useCartStore.setState({ items: [{ ...medovik, weightKg: 7.5 }] });
    const user = await openDrawer();

    await user.click(screen.getByRole("button", { name: "Увеличить массу Медовик классический" }));
    await waitFor(() =>
      expect(useCartStore.getState().items[0].weightKg).toBe(8),
    );
    expect(screen.getByRole("button", { name: "Увеличить массу Медовик классический" })).toBeDisabled();
    // Дальше по клику масса не растёт
    await user.click(screen.getByRole("button", { name: "Увеличить массу Медовик классический" }));
    expect(useCartStore.getState().items[0].weightKg).toBe(8);
  });

  it("удаляет позицию и пересчитывает сумму по остатку", async () => {
    useCartStore.setState({ items: [medovik, cupcakes] });
    const user = await openDrawer();

    await user.click(screen.getByRole("button", { name: "Удалить Медовик классический" }));
    await waitFor(() =>
      expect(useCartStore.getState().items.map((item) => item.slug)).toEqual([
        "kapkejki-assorti",
      ]),
    );
    expect(screen.queryByText("Медовик классический")).toBeNull();
    // Осталась только позиция капкейков: 1900 × 1
    expect(cartCakesTotal(useCartStore.getState().items)).toBe(1900);
    expect(within(drawer()).getByText("1 900 ₽")).toBeInTheDocument();
  });

  it("после удаления последней позиции показывает пустое состояние", async () => {
    const user = await openDrawer();
    await user.click(screen.getByRole("button", { name: "Удалить Медовик классический" }));
    await waitFor(() =>
      expect(within(drawer()).getByText("Корзина пуста")).toBeInTheDocument(),
    );
    expect(cartCakesTotal(useCartStore.getState().items)).toBe(0);
  });
});
describe("CartDrawer границы товара", () => {
  it("не двигает массу, если шаг выводит её за максимум товара", async () => {
    // Позиция тяжелее максимума товара: шаг вниз всё ещё выше границы
    useCartStore.setState({ items: [{ ...medovik, weightKg: 9 }] });
    const user = await openDrawer();

    await user.click(
      screen.getByRole("button", { name: "Уменьшить массу Медовик классический" }),
    );
    expect(useCartStore.getState().items[0].weightKg).toBe(9);
  });
});

describe("CartDrawer итог и возврат позиции", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [medovik] });
  });

  it("показывает итог тортов и пометку, что доставка считается на следующем шаге", async () => {
    await openDrawer();

    const dialog = drawer();
    // Итог — только торты: доставка не прибавляется автоматически
    expect(within(dialog).getByText("Итого за торты")).toBeInTheDocument();
    expect(within(dialog).getByText("4 400 ₽")).toBeInTheDocument();
    expect(within(dialog).queryByText("Итого с доставкой")).toBeNull();
    // Доставка названа ориентиром, а не суммой к оплате
    expect(
      within(dialog).getByText(/Стоимость доставки добавится на следующем шаге/),
    ).toBeInTheDocument();
  });

  it("возвращает удалённую позицию кнопкой «Вернуть»", async () => {
    const user = await openDrawer();

    await user.click(screen.getByRole("button", { name: "Удалить Медовик классический" }));
    await waitFor(() =>
      expect(useCartStore.getState().items.map((item) => item.slug)).toEqual([]),
    );

    await user.click(screen.getByRole("button", { name: /Вернуть Медовик классический/ }));
    await waitFor(() =>
      expect(useCartStore.getState().items.map((item) => item.slug)).toEqual([
        "medovik",
      ]),
    );
    // Вес восстановленной позиции сохранился
    expect(useCartStore.getState().items[0].weightKg).toBe(2);
  });

  it("ящик — модальное окно справа с заголовком и блокировкой скролла", async () => {
    renderWithProviders(<CartDrawer open onClose={() => {}} />);
    const dialog = await waitFor(() => drawer());

    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(document.body.style.overflow).toBe("hidden");
  });
});
