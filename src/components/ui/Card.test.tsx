import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Card, CardDescription, CardTitle } from "./Card";

describe("Card", () => {
  it("карточка рендерит div с базовыми стилями и своим классом", () => {
    render(
      <Card data-testid="card" className="mt-4">
        Товар
      </Card>,
    );
    const card = screen.getByTestId("card");
    expect(card.tagName).toBe("DIV");
    expect(card.className).toContain("rounded-card");
    expect(card.className).toContain("border-line-subtle");
    expect(card.className).toContain("mt-4");
  });

  it("заголовок карточки — это h3 с засечным шрифтом", () => {
    render(<CardTitle>Торт «Медовик»</CardTitle>);
    const title = screen.getByRole("heading", { level: 3 });
    expect(title.textContent).toBe("Торт «Медовик»");
    expect(title.className).toContain("font-serif");
  });

  it("описание карточки — абзац с приглушённым текстом", () => {
    render(<CardDescription>Срок изготовления 2 дня</CardDescription>);
    const description = screen.getByText("Срок изготовления 2 дня");
    expect(description.tagName).toBe("P");
    expect(description.className).toContain("text-muted");
  });
});