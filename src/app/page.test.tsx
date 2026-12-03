import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

// OrganizationJsonLd тянет настройки асинхронным серверным компонентом —
// в jsdom такой компонент не отрисовывается, поэтому проверяем сам факт подключения
const { organizationJsonLdMock } = vi.hoisted(() => ({
  organizationJsonLdMock: vi.fn(() => null),
}));
vi.mock("@/components/seo/OrganizationJsonLd", () => ({
  OrganizationJsonLd: organizationJsonLdMock,
}));

import Home from "./page";
import { renderWithProviders } from "../../test/utils";

/** Главная витрины: состав и порядок секций страницы */
beforeEach(() => {
  organizationJsonLdMock.mockClear();
});

describe("Home", () => {
  it("собирает все секции витрины на одной странице", () => {
    renderWithProviders(<Home />);

    const headings = [
      "Торты на заказ из натуральных ингредиентов",
      "Почему заказывают у нас",
      "Категории",
      "Популярные торты",
      "Как сделать заказ",
      "Частые вопросы",
      "Отзывы покупателей",
      "Соберём торт под ваш повод",
    ];
    for (const name of headings) {
      expect(screen.getByRole("heading", { name })).toBeInTheDocument();
    }
  });

  it("держит порядок секций по якорям: категории, популярные, шаги, FAQ, отзывы", () => {
    const { container } = renderWithProviders(<Home />);

    const ids = Array.from(container.querySelectorAll("section[id]")).map(
      (section) => section.id,
    );
    expect(ids).toEqual([
      "categories",
      "popular",
      "how-to-order",
      "faq",
      "reviews",
    ]);
  });

  it("подключает структурированную разметку организации для поисковиков", () => {
    renderWithProviders(<Home />);

    expect(organizationJsonLdMock).toHaveBeenCalledTimes(1);
  });
});