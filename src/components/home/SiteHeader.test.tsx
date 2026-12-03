import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// Путь маршрута управляем внутри теста: проверяем активный пункт навигации
let pathname = "/";
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

import { SiteHeader } from "./SiteHeader";
import { renderWithProviders } from "../../../test/utils";

describe("SiteHeader", () => {
  it("показывает логотип, навигацию, корзину и кнопку заявки", () => {
    renderWithProviders(<SiteHeader />);

    expect(screen.getByRole("link", { name: /Сладкая жизнь/ })).toHaveAttribute(
      "href",
      "/",
    );
    expect(
      screen.getByRole("navigation", { name: "Основная навигация" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Корзина/ })).toHaveAttribute(
      "href",
      "/order",
    );
    expect(
      screen.getByRole("link", { name: "Оформить заявку" }),
    ).toHaveAttribute("href", "/order");
    // Гость видит вход, а не кабинет
    expect(screen.getByRole("link", { name: "Войти" })).toHaveAttribute(
      "href",
      "/login",
    );
  });
});

describe("SiteHeader: активный пункт", () => {
  it("помечает aria-current пункт текущего раздела", () => {
    pathname = "/cakes";
    renderWithProviders(<SiteHeader />);

    const cakes = screen.getByRole("link", { name: "Торты" });
    expect(cakes).toHaveAttribute("aria-current", "page");
    // Якорные пункты главной на внутренней странице не активны
    expect(
      screen.getByRole("link", { name: "Как заказать" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("на главной активен якорный пункт", () => {
    pathname = "/";
    renderWithProviders(<SiteHeader />);

    expect(screen.getByRole("link", { name: "Отзывы" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});

describe("SiteHeader: корзина", () => {
  it("показывает счётчик позиций после добавления товара", async () => {
    pathname = "/";
    const { useCartStore } = await import("@/store/cart");
    useCartStore.getState().addItem({
      productId: "p-1",
      slug: "medovik",
      title: "Медовик классический",
      pricePerKg: "2200.00",
      weightKg: 2,
    });

    renderWithProviders(<SiteHeader />);

    expect(await screen.findByTestId("cart-count")).toHaveTextContent("1");
    expect(
      screen.getByRole("link", { name: /Корзина, позиций: 1/ }),
    ).toBeInTheDocument();
  });
});

describe("SiteHeader: вошедший покупатель", () => {
  it("ведёт в кабинет заявок вместо страницы входа", async () => {
    pathname = "/";
    const { useAuthStore } = await import("@/store/auth");
    useAuthStore.getState().setSession("token-1", {
      id: "cust-1",
      email: "anna@example.com",
      name: "Анна",
      phone: null,
    });

    renderWithProviders(<SiteHeader />);

    expect(screen.getByRole("link", { name: "Мои заявки" })).toHaveAttribute(
      "href",
      "/cabinet",
    );
    expect(
      screen.queryByRole("link", { name: "Войти" }),
    ).not.toBeInTheDocument();
  });
});
