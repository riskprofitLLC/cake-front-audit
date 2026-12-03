import { act, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Drawer } from "./Drawer";

/** Ящик: ловушка фокуса и реакция на клавиши */

const children = (
  <>
    <button type="button">Первая</button>
    <button type="button">Вторая</button>
  </>
);

describe("Drawer", () => {
  it("держит фокус внутри панели по Tab", () => {
    const { container } = render(
      <Drawer open onClose={() => {}} title="Заголовок">
        {children}
      </Drawer>,
    );

    const buttons = container.querySelectorAll<HTMLElement>("button");
    // Фокус ушёл на первый управляющий элемент панели — кнопку «Закрыть»
    expect(document.activeElement).toBe(buttons[0]);

    // Tab на последнем элементе возвращает на первый
    buttons[buttons.length - 1].focus();
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Tab", bubbles: true }),
    );
    expect(document.activeElement).toBe(buttons[0]);
  });

  it("не падает на Tab, когда панель ящика уже размонтирована", () => {
    // Перехватываем обработчик клавиатуры, который ящик навесил на документ
    const addSpy = vi.spyOn(document, "addEventListener");

    const view = (open: boolean) => (
      <Drawer open={open} onClose={() => {}} title="Заголовок">
        {children}
      </Drawer>
    );

    const { rerender } = render(view(false));
    rerender(view(true));
    rerender(view(false));

    const calls = addSpy.mock.calls.filter((call) => call[0] === "keydown");
    expect(calls.length).toBeGreaterThan(0);
    const handler = calls[calls.length - 1][1] as EventListener;
    addSpy.mockRestore();

    // Панель размонтирована — ref обнулён, запрос фокусируемых уходит в []
    expect(() =>
      handler({
        key: "Tab",
        shiftKey: false,
        preventDefault: () => {},
      } as unknown as KeyboardEvent),
    ).not.toThrow();
  });

  it("сбрасывает анимацию при закрытии открытого ящика", async () => {
    const view = (
      <Drawer open onClose={() => {}} title="Заголовок">
        {children}
      </Drawer>
    );
    const { container, rerender } = render(view);

    // Ждём кадр, на котором панель получает класс «открыта»
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    const panel = container.querySelector('[role="dialog"]');
    expect(panel?.className).toContain("translate-x-0");

    rerender(
      <Drawer open={false} onClose={() => {}} title="Заголовок">
        {children}
      </Drawer>,
    );

    // Ящик закрыт — разметки панели в документе нет
    expect(container.querySelector('[role="dialog"]')).toBeNull();
  });

  it("Shift+Tab вне панели возвращает фокус на последний элемент", async () => {
    const { container } = render(
      <Drawer open onClose={() => {}} title="Заголовок">
        {children}
      </Drawer>,
    );

    const buttons = container.querySelectorAll<HTMLElement>("button");
    const last = buttons[buttons.length - 1];

    // Фокус ушёл за пределы панели — Shift+Tab заводит его обратно внутрь
    (document.activeElement as HTMLElement | null)?.blur();
    document.body.focus();

    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Tab", shiftKey: true }),
    );

    expect(document.activeElement).toBe(last);
  });
});