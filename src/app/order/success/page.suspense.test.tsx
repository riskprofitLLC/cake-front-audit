import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import OrderSuccessPage from "./page";
import { setSearchParams } from "../../../../test/nextNavigation";
import { renderWithProviders } from "../../../../test/utils";

/** Страница успешной заявки: скелетон ожидания параметров и битые суммы */

// Параметры заявки «зависают» на промисе — страница показывает фолбэк Suspense
vi.mock("next/navigation", async () => {
  const actual = await vi.importActual<typeof import("next/navigation")>(
    "next/navigation",
  );
  return {
    ...actual,
    useSearchParams: () => {
      throw new Promise<URLSearchParams>(() => {});
    },
  };
});

describe("страница успешной заявки ожидание", () => {
  it("показывает скелетон, пока параметры заявки не готовы", () => {
    setSearchParams({ number: "1010" });
    renderWithProviders(<OrderSuccessPage />);

    expect(screen.getByText("Загружаем данные заявки…")).toBeInTheDocument();
    expect(screen.queryByText("Заявка принята")).toBeNull();
  });
});
