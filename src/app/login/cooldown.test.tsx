import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import LoginPage from "./page";
import { renderWithProviders } from "../../../test/utils";

/** Кулдаун повторной отправки кода: таймер страницы входа */

// Сеть здесь не нужна — важна только логика таймера, поэтому слой API подменён.
vi.mock("@/lib/api/client", () => ({
  api: { post: vi.fn().mockResolvedValue({ data: {} }) },
  getApiErrorMessage: () => "Ошибка",
}));

describe("кулдаун повторной отправки кода", () => {
  it("держит кнопку заблокированной и отпускает по таймеру", async () => {
    vi.useFakeTimers();
    try {
      renderWithProviders(<LoginPage />);
      fireEvent.change(screen.getByLabelText(/^Email/), {
        target: { value: "anna@example.com" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Получить код" }));

      // Дожидаемся ответа на запрос кода микрозадачами — waitFor на фейковых
      // таймерах не работает
      for (let i = 0; i < 10; i += 1) {
        await act(async () => {
          await Promise.resolve();
        });
      }
      expect(
        screen.getByRole("button", { name: /Отправить снова \(30\)/ }),
      ).toBeDisabled();

      // Кулдаун отсчитан — повторная отправка снова доступна. Тикаем по секунде:
      // между тиками React должен успеть перерисовать кнопку.
      for (let second = 0; second < 31; second += 1) {
        await act(async () => {
          await vi.advanceTimersByTimeAsync(1000);
        });
      }
      const again = screen.getByRole("button", { name: "Отправить снова" });
      expect(again).toBeEnabled();

      // Повторный запрос кода снова запускает кулдаун
      fireEvent.click(again);
      for (let i = 0; i < 5; i += 1) {
        await act(async () => {
          await Promise.resolve();
        });
      }
      expect(
        screen.getByRole("button", { name: /Отправить снова \(30\)/ }),
      ).toBeDisabled();
    } finally {
      vi.useRealTimers();
    }
  });
});
