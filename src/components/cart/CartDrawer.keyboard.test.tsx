import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CartDrawer } from "./CartDrawer";
import { useCartStore, type CartItem } from "@/store/cart";
import { renderWithProviders } from "../../../test/utils";

/** Ящик корзины: закрытие с клавиатуры, ловушка фокуса и формы слова «позиция» */

const medovik: CartItem = {
  productId: "aaaaaaaa-aaaa-4aaa-8aaa-000000000001",
  slug: "medovik",
  title: "Медовик классический",
  pricePerKg: "2200.00",
  weightKg: 2,
};

const cupcakes: CartItem = {
  productId: "aaaaaaaa-aaaa-4aaa-8aaa-000000000005",
  slug: "kapkejki-assorti",
  title: "Капкейки ассорти",
  pricePerKg: "1900.00",
  weightKg: 1,
};

const drawer = () => screen.getByRole("dialog", { name: "Корзина" });

describe("CartDrawer клавиатура и счётчик", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [medovik] });
  });

  it("Escape закрывает ящик", async () => {
    const onClose = vi.fn();
    renderWithProviders(<CartDrawer open onClose={onClose} />);
    await waitFor(() =>
      expect(within(drawer()).getByText("Медовик классический")).toBeInTheDocument(),
    );

    await userEvent.setup().keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });

  it("Tab по кругу остаётся внутри ящика", async () => {
    const user = userEvent.setup();
    renderWithProviders(<CartDrawer open onClose={() => {}} />);
    await waitFor(() =>
      expect(within(drawer()).getByText("Медовик классический")).toBeInTheDocument(),
    );

    const focusable = Array.from(
      drawer().querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled])',
      ),
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    // С последнего элемента Tab уводит на первый — фокус не утекает со страницы
    last.focus();
    await user.tab();
    expect(document.activeElement).toBe(first);

    // Shift+Tab с первого возвращает на последний
    first.focus();
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(last);
  });

  it("склоняет слово «позиция» по числу товаров", async () => {
    useCartStore.setState({ items: [medovik] });
    renderWithProviders(<CartDrawer open onClose={() => {}} />);
    await waitFor(() =>
      expect(within(drawer()).getByText(/^1 позиция ·/)).toBeInTheDocument(),
    );

    useCartStore.setState({ items: [medovik, cupcakes] });
    await waitFor(() =>
      expect(within(drawer()).getByText(/^2 позиции ·/)).toBeInTheDocument(),
    );

    useCartStore.setState({
      items: [medovik, cupcakes, { ...cupcakes, productId: "x", slug: "x" }],
    });
    await waitFor(() =>
      expect(within(drawer()).getByText(/^3 позиции ·/)).toBeInTheDocument(),
    );

    useCartStore.setState({
      items: [
        medovik,
        cupcakes,
        { ...cupcakes, productId: "x", slug: "x" },
        { ...cupcakes, productId: "y", slug: "y" },
        { ...cupcakes, productId: "z", slug: "z" },
      ],
    });
    await waitFor(() =>
      expect(within(drawer()).getByText(/^5 позиций ·/)).toBeInTheDocument(),
    );

    // Одиннадцать позиций: единица в середине числа даёт форму «позиций»
    useCartStore.setState({
      items: Array.from({ length: 11 }, (_, index) => ({
        ...cupcakes,
        productId: `p-${index}`,
        slug: `p-${index}`,
      })),
    });
    await waitFor(() =>
      expect(within(drawer()).getByText(/^11 позиций ·/)).toBeInTheDocument(),
    );
  });

  it("склоняет слово «позиция» для чисел с десятками", async () => {
    renderWithProviders(<CartDrawer open onClose={() => {}} />);

    // Дюжина: десяток в середине числа оставляет форму «позиций»
    useCartStore.setState({
      items: Array.from({ length: 12 }, (_, index) => ({
        ...cupcakes,
        productId: `d-${index}`,
        slug: `d-${index}`,
      })),
    });
    await waitFor(() =>
      expect(within(drawer()).getByText(/^12 позиций ·/)).toBeInTheDocument(),
    );

    // Две дюжины: хвост 2..4 при сотнях даёт форму «позиции»
    useCartStore.setState({
      items: Array.from({ length: 22 }, (_, index) => ({
        ...cupcakes,
        productId: `e-${index}`,
        slug: `e-${index}`,
      })),
    });
    await waitFor(() =>
      expect(within(drawer()).getByText(/^22 позиции ·/)).toBeInTheDocument(),
    );
  });
});
