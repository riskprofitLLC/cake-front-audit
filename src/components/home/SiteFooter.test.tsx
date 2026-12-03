import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { SiteFooter } from "./SiteFooter";
import { server } from "../../../test/mswServer";
import { renderWithProviders } from "../../../test/utils";

describe("SiteFooter", () => {
  it("берёт адрес самовывоза и цену доставки из публичных настроек", async () => {
    renderWithProviders(<SiteFooter />);

    await waitFor(() =>
      expect(screen.getByText(/Москва, ул\. Пекарская, 7/)).toBeInTheDocument(),
    );
    // Цена доставки из настроек (300 ₽ в фикстурах), без хардкода «по Москве»
    expect(screen.getByText(/Доставка — 300 ₽/)).toBeInTheDocument();
    expect(screen.getByText(/Интервалы доставки: 10–12/)).toBeInTheDocument();
  });

  it("ведёт в разделы витрины и кабинета", () => {
    renderWithProviders(<SiteFooter />);

    expect(
      screen.getByRole("navigation", { name: "Разделы витрины" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Кабинет покупателя" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Все торты" })).toHaveAttribute(
      "href",
      "/cakes",
    );
    expect(screen.getByRole("link", { name: "Мои заявки" })).toHaveAttribute(
      "href",
      "/cabinet",
    );
  });
});

describe("SiteFooter: условия получения", () => {
  it("скрывает интервалы доставки, если их нет в настройках", async () => {
    server.use(
      http.get("/api/v1/settings/public", () =>
        HttpResponse.json({
          deliveryPrice: "300.00",
          prepaymentDefaultPercent: "50",
          pickupAddress: "Москва, ул. Пекарская, 7",
          deliverySlots: [],
        }),
      ),
    );

    renderWithProviders(<SiteFooter />);

    await waitFor(() =>
      expect(screen.getByText(/Доставка — 300 ₽/)).toBeInTheDocument(),
    );
    expect(
      screen.queryByText(/Интервалы доставки/),
    ).not.toBeInTheDocument();
  });

  it("до загрузки настроек показывает скелетоны вместо адреса", () => {
    renderWithProviders(<SiteFooter />);

    expect(
      screen.queryByText(/Москва, ул\. Пекарская, 7/),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/© \d{4} Сладкая жизнь/)).toBeInTheDocument();
  });
});
