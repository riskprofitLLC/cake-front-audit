import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// Маршрут задаём в тесте: в кабинете продавца публичной оболочки быть не должно
let pathname = "/";
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

import { SiteChrome } from "./SiteChrome";
import { renderWithProviders } from "../../../test/utils";

describe("SiteChrome", () => {
  it("на витрине показывает шапку и подвал", () => {
    pathname = "/cakes";
    renderWithProviders(
      <SiteChrome>
        <p>Содержимое страницы</p>
      </SiteChrome>,
    );

    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(screen.getByText("Содержимое страницы")).toBeInTheDocument();
  });

  it("в кабинете продавца скрывает публичные шапку и подвал", () => {
    pathname = "/admin/products";
    renderWithProviders(
      <SiteChrome>
        <p>Кабинет продавца</p>
      </SiteChrome>,
    );

    expect(screen.queryByRole("banner")).not.toBeInTheDocument();
    expect(screen.queryByRole("contentinfo")).not.toBeInTheDocument();
    expect(screen.getByText("Кабинет продавца")).toBeInTheDocument();
  });
});
