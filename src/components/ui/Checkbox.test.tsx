import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Checkbox } from "./Checkbox";

/** Чекбокс: подпись, ошибка и собственный класс */

describe("Checkbox", () => {
  it("подпись связана с чекбоксом через htmlFor", () => {
    const { container } = render(
      <Checkbox id="agree" label="Согласен с условиями" />,
    );

    // Связь делаем через for/id — её же проверяет скринридер
    const input = container.querySelector("input");
    const label = container.querySelector("label");
    expect(input).toHaveAttribute("type", "checkbox");
    expect(label).toHaveTextContent("Согласен с условиями");
    expect(label).toHaveAttribute("for", input?.id);
  });

  it("переключение сообщает onChange", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Checkbox id="gift" label="Упаковать в подарок" onChange={onChange} />,
    );
    await user.click(screen.getByRole("checkbox"));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("без ошибки поле не помечается невалидным и не ссылается на alert", () => {
    render(<Checkbox id="clean" label="Без ошибок" />);
    const input = screen.getByRole("checkbox");
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input).not.toHaveAttribute("aria-describedby");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("ошибка с id связывается с полем через aria-describedby", () => {
    render(<Checkbox id="agree" label="Согласен" error="Нужно согласие" />);
    const input = screen.getByRole("checkbox");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("aria-describedby", "agree-error");
    expect(document.getElementById("agree-error")?.textContent).toContain(
      "Нужно согласие",
    );
  });

  it("ошибка без id показывается, но не связывается с полем", () => {
    const { container } = render(
      <Checkbox label="Согласен" error="Нужно согласие" />,
    );

    // Без id не к чему привязать aria-describedby — ошибку всё равно показываем
    const input = container.querySelector("input");
    expect(input).not.toHaveAttribute("id");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).not.toHaveAttribute("aria-describedby");
    expect(container.querySelector("[role='alert']")).toHaveTextContent(
      "Нужно согласие",
    );
  });

  it("собственный класс добавляется к стилям чекбокса", () => {
    render(<Checkbox id="big" label="Крупный" className="h-6 w-6" />);
    expect(screen.getByRole("checkbox").className).toContain("h-6 w-6");
  });
});
