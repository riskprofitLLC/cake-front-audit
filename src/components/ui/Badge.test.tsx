import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Badge } from "./Badge";

describe("Badge", () => {
  it("нейтральный тон применяется по умолчанию", () => {
    render(<Badge>Новинка</Badge>);
    const badge = screen.getByText("Новинка");
    expect(badge.className).toContain("bg-cream");
    expect(badge.className).toContain("text-espresso");
  });

  it.each([
    ["pink", "bg-blush"],
    ["gold", "bg-gold"],
    ["green", "bg-success"],
    ["red", "bg-danger"],
  ] as const)("тон %s даёт свой цвет фона", (tone, expected) => {
    render(<Badge tone={tone}>Метка</Badge>);
    expect(screen.getByText("Метка").className).toContain(expected);
  });

  it("дополнительный класс не вытесняет базовые стили", () => {
    render(<Badge className="ml-auto">Скидка</Badge>);
    const badge = screen.getByText("Скидка");
    expect(badge.className).toContain("ml-auto");
    expect(badge.className).toContain("rounded-full");
  });

  it("остальные атрибуты span проходят насквозь", () => {
    render(
      <Badge data-testid="badge-id" title="Подсказка">
        Вес
      </Badge>,
    );
    const badge = screen.getByTestId("badge-id");
    expect(badge.tagName).toBe("SPAN");
    expect(badge).toHaveAttribute("title", "Подсказка");
  });
});