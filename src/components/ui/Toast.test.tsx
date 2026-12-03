import { render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ToastProvider, useToast } from "./Toast";

function Trigger({ tone }: { tone?: "success" | "error" | "info" }) {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast.show("Товар добавлен", tone)}>
      Показать
    </button>
  );
}

describe("Toast", () => {
  it("закрывается вручную кнопкой", async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Показать" }));
    expect(screen.getByText("Товар добавлен")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Закрыть уведомление" }));
    expect(screen.queryByText("Товар добавлен")).not.toBeInTheDocument();
  });

  it("ошибка озвучивается как alert", async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <Trigger tone="error" />
      </ToastProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Показать" }));
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("успех озвучивается как status", async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <Trigger tone="success" />
      </ToastProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Показать" }));
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("снимает таймеры при размонтировании", async () => {
    const clearSpy = vi.spyOn(window, "clearTimeout");
    const user = userEvent.setup();
    const view = render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Показать" }));
    view.unmount();
    expect(clearSpy).toHaveBeenCalled();
    clearSpy.mockRestore();
  });
});

describe("useToast вне провайдера", () => {
  it("падает с понятной ошибкой", async () => {
    // Хук рассчитан на дерево внутри ToastProvider — иначе он честно ругается
    const { useToast } = await import("./Toast");
    expect(() => renderHook(() => useToast())).toThrow(
      /useToast должен вызываться внутри ToastProvider/,
    );
  });
});
