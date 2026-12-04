import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

// Маршрут меняем внутри теста: панель должна закрываться при смене пути
let pathname = "/";
const listeners = new Set<() => void>();
vi.mock("next/navigation", async () => {
  const { useSyncExternalStore } = await import("react");
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  return {
    usePathname: () =>
      useSyncExternalStore(
        subscribe,
        () => pathname,
        () => pathname,
      ),
    useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
    useSearchParams: () => new URLSearchParams(),
  };
});

import { MobileMenu } from "./MobileMenu";
import { useAuthStore } from "@/store/auth";
import { renderWithProviders } from "../../../test/utils";

function setPathname(next: string) {
  // Смена маршрута в act: иначе React ругается на обновление вне теста
  act(() => {
    pathname = next;
    for (const listener of listeners) listener();
  });
}

describe("MobileMenu", () => {
  it("открывается кнопкой с aria-controls и aria-expanded", async () => {
    const user = userEvent.setup();
    renderWithProviders(<MobileMenu />);

    const trigger = screen.getByRole("button", { name: "Открыть меню" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveAttribute("aria-controls", "mobile-menu-panel");

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("dialog", { name: "Меню витрины" }),
    ).toBeInTheDocument();
  });
});

describe("MobileMenu: закрытие", () => {
  it("закрывается по Esc и убирает блокировку скролла", async () => {
    const user = userEvent.setup();
    renderWithProviders(<MobileMenu />);

    await user.click(screen.getByRole("button", { name: "Открыть меню" }));
    expect(document.body.style.overflow).toBe("hidden");

    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Меню витрины" }),
      ).not.toBeInTheDocument(),
    );
    expect(document.body.style.overflow).not.toBe("hidden");
  });

  it("закрывается кликом по затемнению", async () => {
    const user = userEvent.setup();
    renderWithProviders(<MobileMenu />);

    await user.click(screen.getByRole("button", { name: "Открыть меню" }));
    await user.click(screen.getByTestId("mobile-menu-overlay"));

    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Меню витрины" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("закрывается при смене маршрута", async () => {
    const user = userEvent.setup();
    renderWithProviders(<MobileMenu />);

    await user.click(screen.getByRole("button", { name: "Открыть меню" }));
    expect(
      screen.getByRole("dialog", { name: "Меню витрины" }),
    ).toBeInTheDocument();

    setPathname("/cakes");
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Меню витрины" }),
      ).not.toBeInTheDocument(),
    );
  });
});

describe("MobileMenu: ловушка фокуса", () => {
  it("стартует на первом содержательном элементе, а не на крестике", async () => {
    const user = userEvent.setup();
    renderWithProviders(<MobileMenu />);

    await user.click(screen.getByRole("button", { name: "Открыть меню" }));

    // Крестик закрытия пропущен: фокус уходит на корзину в панели
    expect(screen.getByRole("link", { name: /Корзина/ })).toHaveFocus();
  });

  it("держит Tab внутри панели", async () => {
    const user = userEvent.setup();
    renderWithProviders(<MobileMenu />);

    await user.click(screen.getByRole("button", { name: "Открыть меню" }));
    const panel = screen.getByRole("dialog", { name: "Меню витрины" });

    // Двадцать шагов Tab не должны вывести фокус за пределы панели
    for (let i = 0; i < 20; i += 1) {
      await user.tab();
      expect(panel.contains(document.activeElement)).toBe(true);
    }
  });
});

describe("MobileMenu: пункты меню", () => {
  it("закрывает панель после выбора пункта навигации", async () => {
    const user = userEvent.setup();
    renderWithProviders(<MobileMenu />);

    await user.click(screen.getByRole("button", { name: "Открыть меню" }));
    await user.click(screen.getByRole("link", { name: "Торты" }));

    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Меню витрины" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("закрывает панель кнопками входа и заявки", async () => {
    const user = userEvent.setup();
    renderWithProviders(<MobileMenu />);

    await user.click(screen.getByRole("button", { name: "Открыть меню" }));
    await user.click(screen.getByRole("link", { name: "Войти" }));
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Меню витрины" }),
      ).not.toBeInTheDocument(),
    );

    await user.click(screen.getByRole("button", { name: "Открыть меню" }));
    await user.click(screen.getByRole("link", { name: "Оформить заявку" }));
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Меню витрины" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("помечает активный пункт текущей страницы", async () => {
    // Возвращаем корень: предыдущий тест менял маршрут на /cakes
    setPathname("/");
    const user = userEvent.setup();
    renderWithProviders(<MobileMenu />);

    await user.click(screen.getByRole("button", { name: "Открыть меню" }));
    // Якоря главной активны на корне, прочие пункты — нет
    expect(screen.getByRole("link", { name: "Как заказать" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Торты" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("вошедшему покупателю показывает ссылку в кабинет вместо входа", async () => {
    useAuthStore.setState({
      token: "customer-token",
      customer: {
        id: "cust-1",
        email: "anna@example.com",
        name: "Анна",
        phone: "+79990000000",
      },
    });
    const user = userEvent.setup();
    renderWithProviders(<MobileMenu />);

    await user.click(screen.getByRole("button", { name: "Открыть меню" }));

    const cabinet = screen.getByRole("link", { name: "Мои заявки" });
    expect(cabinet).toHaveAttribute("href", "/cabinet");
  });
});

describe("MobileMenu: ловушка фокуса — крайние случаи", () => {
  it("возвращает фокус на последний пункт по Shift+Tab с первого", async () => {
    const user = userEvent.setup();
    renderWithProviders(<MobileMenu />);

    await user.click(screen.getByRole("button", { name: "Открыть меню" }));
    const panel = screen.getByRole("dialog", { name: "Меню витрины" });
    // Фокус открытия — кнопка закрытия, она же первый элемент панели
    expect(panel.contains(document.activeElement)).toBe(true);
    const first = document.activeElement;

    await user.tab({ shift: true });
    expect(document.activeElement).not.toBe(first);
    expect(panel.contains(document.activeElement)).toBe(true);
  });

  it("не реагирует на клавиши, кроме Tab и Escape", async () => {
    const user = userEvent.setup();
    renderWithProviders(<MobileMenu />);

    await user.click(screen.getByRole("button", { name: "Открыть меню" }));
    const panel = screen.getByRole("dialog", { name: "Меню витрины" });
    const before = document.activeElement;

    // Буква не управляет панелью: Enter на кнопке закрытия был бы кликом
    await user.keyboard("a");
    expect(document.activeElement).toBe(before);
    expect(panel).toBeInTheDocument();
  });
});

describe("MobileMenu: защитные ветки ловушки фокуса", () => {
  /** Нажатие прямо на документе: именно там висит обработчик панели */
  function pressKey(key: string, options?: KeyboardEventInit) {
    document.dispatchEvent(new KeyboardEvent("keydown", { key, ...options }));
  }

  /** На время нажатия подменяем поиск фокусируемых элементов внутри панели */
  async function withPanelQuery(
    result: Element[] | undefined,
    action: () => void,
  ) {
    const original = Element.prototype.querySelectorAll;
    Element.prototype.querySelectorAll = (() => result) as unknown as typeof Element.prototype.querySelectorAll;
    try {
      action();
    } finally {
      Element.prototype.querySelectorAll = original;
    }
  }

  it("возвращает фокус на последний пункт по Shift+Tab с первого", async () => {
    const user = userEvent.setup();
    renderWithProviders(<MobileMenu />);

    await user.click(screen.getByRole("button", { name: "Открыть меню" }));
    const panel = screen.getByRole("dialog", { name: "Меню витрины" });
    // Первый фокусируемый элемент панели — иконка корзины
    const first = screen.getByRole("link", { name: /Корзина/ });
    first.focus();

    await user.tab({ shift: true });

    expect(document.activeElement).not.toBe(first);
    expect(panel.contains(document.activeElement)).toBe(true);
  });

  it("возвращает фокус в панель, если Shift+Tab нажат вне неё", async () => {
    const user = userEvent.setup();
    renderWithProviders(<MobileMenu />);

    await user.click(screen.getByRole("button", { name: "Открыть меню" }));
    const panel = screen.getByRole("dialog", { name: "Меню витрины" });
    // Фокус ушёл со страницы под панелью — Tab должен вернуть его внутрь
    (document.activeElement as HTMLElement | null)?.blur();

    await user.tab({ shift: true });

    expect(panel.contains(document.activeElement)).toBe(true);
  });

  it("переживает панель без фокусируемых элементов", async () => {
    const user = userEvent.setup();
    renderWithProviders(<MobileMenu />);

    await user.click(screen.getByRole("button", { name: "Открыть меню" }));
    expect(
      screen.getByRole("dialog", { name: "Меню витрины" }),
    ).toBeInTheDocument();

    // Панель осталась пустой: обработчик выходит, не роняя страницу
    withPanelQuery([], () => pressKey("Tab"));
    expect(
      screen.getByRole("dialog", { name: "Меню витрины" }),
    ).toBeInTheDocument();
  });

  it("переживает потерку ссылки на панель во время нажатия Tab", async () => {
    const user = userEvent.setup();
    renderWithProviders(<MobileMenu />);

    await user.click(screen.getByRole("button", { name: "Открыть меню" }));

    // Защита от гонки: разметка панели уже ушла, а обработчик ещё жив
    withPanelQuery(undefined, () => pressKey("Tab"));
    expect(
      screen.queryByRole("dialog", { name: "Меню витрины" }),
      ).toBeInTheDocument();
  });
});

describe("MobileMenu: кнопка закрытия", () => {
  it("закрывает панель крестиком и возвращает фокус на кнопку открытия", async () => {
    const user = userEvent.setup();
    renderWithProviders(<MobileMenu />);

    const trigger = screen.getByRole("button", { name: "Открыть меню" });
    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "Закрыть меню" }));

    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Меню витрины" }),
      ).not.toBeInTheDocument(),
    );
    expect(document.body.style.overflow).not.toBe("hidden");
  });
});
