import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CatalogView } from "./CatalogView";
import { renderWithProviders } from "../../../test/utils";

/** Каталог до гиддратации persist-стора: фильтры в адрес не пишут */

// Стор ещё не восстановился из localStorage — mounted остаётся false
vi.mock("@/hooks/useHydrated", () => ({
  useHydrated: () => false,
}));

describe("CatalogView до гиддратации", () => {
  it("не пишет фильтры в адрес, пока стор не восстановился", async () => {
    renderWithProviders(<CatalogView />);

    // Каталог отрисован, а синхронизация адреса не запускалась
    expect(await screen.findByText(/Найдено:/)).toBeInTheDocument();
    await waitFor(() =>
      expect(window.location.search).toBe(""),
    );
  });
});
