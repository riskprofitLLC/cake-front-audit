import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CakesPage from "./page";
import { renderWithProviders } from "../../../test/utils";

/** Страница каталога: заголовок витрины и интерактивный каталог под ним */

describe("страница каталога", () => {
  it("показывает заголовок и элементы каталога", async () => {
    renderWithProviders(<CakesPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Каталог тортов" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/массу вы выбираете сами/)).toBeInTheDocument();

    // Каталог реально загружает товары из мока; черновик в публичную выдачу не идёт
    await waitFor(() => expect(screen.getByText("Найдено: 7")).toBeInTheDocument());
  });
});
