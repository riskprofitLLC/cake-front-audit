import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "./ConfirmDialog";

describe("ConfirmDialog", () => {
  it("закрытый диалог ничего не рендерит", () => {
    render(
      <ConfirmDialog
        open={false}
        title="Удалить товар"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("показывает заголовок, описание и подписи кнопок по умолчанию", () => {
    render(
      <ConfirmDialog
        open
        title="Архивировать товар"
        description="Товар исчезнет из витрины"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Архивировать товар")).toBeInTheDocument();
    expect(screen.getByText("Товар исчезнет из витрины")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Отмена" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Подтвердить" })).toBeInTheDocument();
  });

  it("подписи кнопок можно переопределить", () => {
    render(
      <ConfirmDialog
        open
        title="Отменить заявку"
        confirmLabel="Да, отменить"
        cancelLabel="Назад"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Да, отменить" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Назад" })).toBeInTheDocument();
  });

  it("кнопки вызывают свои колбэки", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Удалить отзыв"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Подтвердить" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Отмена" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("во время отправки подтверждение заблокировано и окно не закрывается по Escape", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        open
        loading
        title="Удалить товар"
        onConfirm={vi.fn()}
        onCancel={onCancel}
      />,
    );
    const confirm = screen.getByRole("button", { name: "Подтвердить" });
    expect(confirm).toBeDisabled();
    expect(confirm).toHaveAttribute("aria-busy", "true");
    await user.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(onCancel).not.toHaveBeenCalled();
  });
});
