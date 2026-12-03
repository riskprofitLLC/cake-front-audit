import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MessageComposer } from "./MessageComposer";
import { renderWithProviders } from "../../../test/utils";

/** Поле сообщения переписки: отправка, Enter и счётчик длины */

describe("MessageComposer", () => {
  it("отправляет сообщение и чистит поле", async () => {
    const user = userEvent.setup();
    const onSend = vi.fn().mockResolvedValue(undefined);
    renderWithProviders(<MessageComposer onSend={onSend} />);

    await user.type(screen.getByLabelText("Сообщение"), "Когда будет готово?");
    await user.click(screen.getByRole("button", { name: "Отправить" }));

    await waitFor(() => expect(onSend).toHaveBeenCalledWith("Когда будет готово?"));
    expect((screen.getByLabelText("Сообщение") as HTMLTextAreaElement).value).toBe("");
  });

  it("Enter отправляет, а Shift+Enter переносит строку", async () => {
    const user = userEvent.setup();
    const onSend = vi.fn().mockResolvedValue(undefined);
    renderWithProviders(<MessageComposer onSend={onSend} />);
    const field = screen.getByLabelText("Сообщение");

    await user.type(field, "Первая строка{Shift>}{Enter}{/Shift}");
    expect(onSend).not.toHaveBeenCalled();

    await user.type(field, "{Enter}");
    await waitFor(() =>
      expect(onSend).toHaveBeenCalledWith(expect.stringContaining("Первая строка")),
    );
  });

  it("ошибка отправки показывается под полем", async () => {
    const user = userEvent.setup();
    const onSend = vi.fn().mockRejectedValue({ response: { data: { message: "silo down" } } });
renderWithProviders(<MessageComposer onSend={onSend} />);

await user.type(screen.getByLabelText("Сообщение"), "Вопрос");
await user.click(screen.getByRole("button", { name: "Отправить" }));

expect(await screen.findByText(/silo down/)).toBeInTheDocument();
});

  it("показывает счётчик символов у длинного сообщения", async () => {
    const onSend = vi.fn().mockResolvedValue(undefined);
    renderWithProviders(<MessageComposer onSend={onSend} />);

    // Счётчик появляется только у длинного сообщения (MAX_LENGTH - 200)
    fireEvent.change(screen.getByLabelText("Сообщение"), {
      target: { value: "я".repeat(1900) },
    });
    expect(await screen.findByText(/1900\/2000/)).toBeInTheDocument();
  });
});

describe("MessageComposer во время отправки", () => {
  it("не шлёт сообщение, пока идёт предыдущая отправка", () => {
    const onSend = vi.fn().mockResolvedValue(undefined);
    renderWithProviders(<MessageComposer onSend={onSend} sending />);
    const field = screen.getByLabelText("Сообщение");

    fireEvent.change(field, { target: { value: "Первый вопрос" } });
    // Кнопка отправки под disabled во время отправки — шлём через Enter
    fireEvent.keyDown(field, { key: "Enter" });
    fireEvent.submit(field.closest("form") as HTMLFormElement);

    expect(onSend).not.toHaveBeenCalled();
  });

  it("Enter на пустом поле ничего не отправляет", () => {
    const onSend = vi.fn().mockResolvedValue(undefined);
    renderWithProviders(<MessageComposer onSend={onSend} />);

    fireEvent.keyDown(screen.getByLabelText("Сообщение"), { key: "Enter" });
    expect(onSend).not.toHaveBeenCalled();
  });
});
