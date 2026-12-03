import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import OrderSuccessPage from "./page";
import { setSearchParams } from "../../../../test/nextNavigation";
import { renderWithProviders } from "../../../../test/utils";

/** Страница успешной заявки: номер, итог и предоплата из параметров */

describe("страница успешной заявки", () => {
  it("показывает номер заявки и суммы", () => {
    setSearchParams({ number: "1007", total: "4700.00", prepay: "2200.00" });
    renderWithProviders(<OrderSuccessPage />);

    expect(screen.getByText("Заявка принята")).toBeInTheDocument();
    expect(screen.getByText("1007")).toBeInTheDocument();
    // Итого и предоплата из query-параметров редиректа
    const box = screen.getByText("Итого").closest("dl") as HTMLElement;
    expect(box).toHaveTextContent(/4\s?700/);
    expect(box).toHaveTextContent(/2\s?200/);
    // Предложение открыть кабинет покупателя
    expect(
      screen.getByRole("link", { name: /Открыть кабинет покупателя/ }),
    ).toHaveAttribute("href", "/login");
  });

  it("без параметров показывает понятное состояние вместо прочерков", () => {
    // Прямой заход без номера заявки: объясняем ситуацию и даём выходы
    setSearchParams();
    renderWithProviders(<OrderSuccessPage />);
    expect(screen.getByText("Заявка не найдена")).toBeInTheDocument();
    expect(screen.queryByText("Заявка принята")).toBeNull();
    expect(
      screen.getByRole("link", { name: /Открыть кабинет покупателя/ }),
    ).toHaveAttribute("href", "/login");
  });
});

describe("страница успешной заявки суммы", () => {
  it("без итога не показывает блок сумм", () => {
    setSearchParams({ number: "1008" });
    renderWithProviders(<OrderSuccessPage />);

    expect(screen.getByText("1008")).toBeInTheDocument();
    expect(screen.queryByText("Итого")).toBeNull();
  });

  it("с итогом, но без предоплаты скрывает строку предоплаты", () => {
    setSearchParams({ number: "1009", total: "3900.00" });
    renderWithProviders(<OrderSuccessPage />);

    const box = screen.getByText("Итого").closest("dl") as HTMLElement;
    expect(box).toHaveTextContent(/3\s?900/);
    expect(box).not.toHaveTextContent(/Предоплата/);
  });
});

describe("страница успешной заявки появление", () => {
  it("карточка проявляется после стартового перехода", async () => {
    setSearchParams({ number: "1012", total: "4700.00", prepay: "2200.00" });
    renderWithProviders(<OrderSuccessPage />);

    // Переход рисуем таймером — после него обёртка получает итоговые классы
    const card = screen.getByText("Заявка принята").closest("div") as HTMLElement;
    await waitFor(() => expect(card.className).toContain("opacity-[1]"));
  });
});
