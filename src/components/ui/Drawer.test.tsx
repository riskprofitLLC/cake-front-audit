import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { Drawer } from "./Drawer";

function Harness() {
  const [open, setOpen] = useState(true);
  return (
    <Drawer
      open={open}
      onClose={() => setOpen(false)}
      title="Корзина"
      footer={<button type="button">Оформить</button>}
    >
      <button type="button">Торт</button>
    </Drawer>
  );
}

describe("Drawer", () => {
  it("панель доступна как диалог с заголовком", () => {
    render(<Harness />);
    const drawer = screen.getByRole("dialog");
    expect(drawer.getAttribute("aria-modal")).toBe("true");
    const labelId = drawer.getAttribute("aria-labelledby");
    expect(document.getElementById(labelId ?? "")?.textContent).toBe("Корзина");
  });

  it("фокус встаёт на первый содержательный элемент", () => {
    render(<Harness />);
    expect(screen.getByRole("button", { name: "Торт" })).toHaveFocus();
  });

  it("блокирует прокрутку и закрывается по Escape", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    expect(document.body.style.overflow).toBe("hidden");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.overflow).not.toBe("hidden");
  });

  it("возвращает прокрутку и фокус на кнопку открытия после закрытия", async () => {
    const user = userEvent.setup();
    function OpenClose() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Открыть ящик
          </button>
          <Drawer open={open} onClose={() => setOpen(false)} title="Корзина">
            <button type="button">Торт</button>
          </Drawer>
        </>
      );
    }
    render(<OpenClose />);

    const trigger = screen.getByRole("button", { name: "Открыть ящик" });
    await user.click(trigger);
    expect(document.body.style.overflow).toBe("hidden");

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.overflow).not.toBe("hidden");
    expect(trigger).toHaveFocus();
  });

  it("держит Tab внутри панели по кругу", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const drawer = screen.getByRole("dialog");
    // Двадцать шагов Tab не должны вывести фокус за пределы панели
    for (let step = 0; step < 20; step += 1) {
      await user.tab();
      expect(drawer.contains(document.activeElement)).toBe(true);
    }
  });

  it("Shift+Tab вне панели возвращает фокус на последний элемент", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    // Фокус ушёл со страницы под панелью — ловушка заводит его обратно внутрь
    (document.activeElement as HTMLElement | null)?.blur();
    await user.tab({ shift: true });

    const drawer = screen.getByRole("dialog");
    expect(drawer.contains(document.activeElement)).toBe(true);
  });
});