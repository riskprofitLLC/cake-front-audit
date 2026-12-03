import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// Google-шрифты в тестах не грузятся — отдаём переменные как в проде
vi.mock("next/font/google", () => ({
  Inter: () => ({ variable: "--font-inter" }),
  Playfair_Display: () => ({ variable: "--font-playfair" }),
}));
import RootLayout, { metadata } from "./layout";

/** Корневой лейаут: шрифты, skip-link и общая обёртка страницы */

describe("RootLayout", () => {
  it("оборачивает детей в хром сайта и даёт ссылку к содержимому", () => {
    render(
      <RootLayout>
        <p>Дочерний экран</p>
      </RootLayout>,
    );

    // Skip-link для клавиатурной навигации
    const skip = screen.getByRole("link", {
      name: "К основному содержимому",
    });
    expect(skip).toHaveAttribute("href", "#main");
    expect(screen.getByText("Дочерний экран")).toBeInTheDocument();
  });

  it("метаданные задают шаблон заголовка и базовый адрес", () => {
    expect(metadata.title).toEqual({
      default: "Сладкая жизнь — торты на заказ",
      template: "%s — Сладкая жизнь",
    });
    expect(metadata.metadataBase?.toString()).toBe("http://localhost:5273/");
  });
});