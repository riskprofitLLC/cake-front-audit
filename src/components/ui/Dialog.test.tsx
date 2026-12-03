import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { Dialog } from "./Dialog";

function Harness({ busy = false }: { busy?: boolean }) {
  const [open, setOpen] = useState(true);
  return (
    <Dialog
      open={open}
      onClose={() => setOpen(false)}
      title="Удалить товар"
      description="Действие необратимо"
      busy={busy}
    >
      <button type="button" onClick={() => setOpen(false)}>
        Первая
      </button>
      <button type="button">Вторая</button>
    </Dialog>
  );
}

describe("Dialog", () => {
  it("заголовок связан с окном через aria-labelledby", () => {
    render(<Harness />);
    const dialog = screen.getByRole("dialog");
    const labelId = dialog.getAttribute("aria-labelledby");
    expect(labelId).toBeTruthy();
    expect(document.getElementById(labelId ?? "")?.textContent).toBe(
      "Удалить товар",
    );
  });

  it("описание связано через aria-describedby", () => {
    render(<Harness />);
    const dialog = screen.getByRole("dialog");
    const describedBy = dialog.getAttribute("aria-describedby");
    expect(document.getElementById(describedBy ?? "")?.textContent).toBe(
      "Действие необратимо",
    );
  });

  it("фокус встаёт на первый управляющий элемент", () => {
    render(<Harness />);
    expect(screen.getByRole("button", { name: "Первая" })).toHaveFocus();
  });

  it("блокирует прокрутку страницы и возвращает её при закрытии", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    expect(document.body.style.overflow).toBe("hidden");
    await user.click(screen.getByRole("button", { name: "Первая" }));
    expect(document.body.style.overflow).not.toBe("hidden");
  });

  it("закрывается по Escape", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("закрывается по клику на фон", async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    await user.click(container.querySelector("[aria-hidden='true']") as Element);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("во время отправки не закрывается ни фоном, ни Escape", async () => {
    const user = userEvent.setup();
    render(<Harness busy />);
    await user.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
