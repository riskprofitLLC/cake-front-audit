import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import OrderSuccessPage from "./page";
import { setSearchParams } from "../../../../test/nextNavigation";
import { renderWithProviders } from "../../../../test/utils";

/** Страница успешной заявки: нечисловые суммы не дают ложный остаток */

describe("страница успешной заявки битые суммы", () => {
  it("не считает остаток, если итог или предоплата не числа", async () => {
    setSearchParams({ number: "1011", total: "не-число", prepay: "5000.00" });
    renderWithProviders(<OrderSuccessPage />);

    await waitFor(() =>
      expect(screen.getByText("Заявка принята")).toBeInTheDocument(),
    );
    // Остаток при получении не показываем: считать нечего
    expect(screen.queryByText("Остаток при получении")).toBeNull();
  });
});
