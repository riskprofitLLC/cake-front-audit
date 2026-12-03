import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "./Button";

describe("Button", () => {
  it("состояние загрузки блокирует кнопку и объявляется скринридеру", () => {
    render(<Button loading>Сохранить</Button>);
    const button = screen.getByRole("button", { name: "Сохранить" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
  });

  it("вариант danger отличается классами от primary", () => {
    render(
      <>
        <Button variant="danger">Удалить</Button>
        <Button variant="outline">Отмена</Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "Удалить" }).className).toContain(
      "bg-danger",
    );
    expect(screen.getByRole("button", { name: "Отмена" }).className).toContain(
      "border-line-strong",
    );
  });

  it("fullWidth растягивает кнопку на всю ширину", () => {
    render(<Button fullWidth>В корзину</Button>);
    expect(screen.getByRole("button", { name: "В корзину" }).className).toContain(
      "w-full",
    );
  });
});
