import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

// Гонка из продакшена: панель открывается раньше, чем React прикрепит ref
// кнопки закрытия. Имитируем один «неприкреплённый» ref на время открытия.
let fakeNextRefRead = false;
let fakeConsumed = false;

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return {
    ...actual,
    useRef: <T,>(initialValue: T) => {
      const real = actual.useRef(initialValue);
      return {
        get current() {
          if (fakeNextRefRead && !fakeConsumed) {
            fakeConsumed = true;
            return undefined as T;
          }
          return real.current;
        },
        set current(value: T) {
          real.current = value;
        },
      };
    },
  };
});

import { MobileMenu } from "./MobileMenu";
import { renderWithProviders } from "../../../test/utils";

describe("MobileMenu: ref кнопки закрытия не прикреплён", () => {
  it("ставит фокус на первый пункт панели вместо кнопки закрытия", async () => {
    const user = userEvent.setup();
    renderWithProviders(<MobileMenu />);

    // В эффекте открытия первым читается ref кнопки закрытия — отдаём пустым
    fakeNextRefRead = true;
    fakeConsumed = false;
    await user.click(screen.getByRole("button", { name: "Открыть меню" }));
    fakeNextRefRead = false;

    expect(screen.getByRole("link", { name: /Корзина/ })).toBe(
      document.activeElement,
    );
  });
});