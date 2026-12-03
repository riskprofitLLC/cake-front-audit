import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SectionContainer } from "./SectionContainer";
import Link from "next/link";
import { renderWithProviders } from "../../../test/utils";

/** Единая обёртка секций главной: якорь, заголовок, подзаголовок и действие */
describe("SectionContainer", () => {
  it("рендерит якорь, заголовок и подзаголовок", () => {
    const { container } = renderWithProviders(
      <SectionContainer id="popular" title="Популярные торты" subtitle="Хиты">
        <p>Содержимое секции</p>
      </SectionContainer>,
    );

    const section = container.querySelector("section");
    expect(section).toHaveAttribute("id", "popular");
    expect(
      screen.getByRole("heading", { level: 2, name: "Популярные торты" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Хиты")).toBeInTheDocument();
    expect(screen.getByText("Содержимое секции")).toBeInTheDocument();
  });

  it("без подзаголовка не оставляет пустой абзац", () => {
    const { container } = renderWithProviders(
      <SectionContainer title="Без подзаголовка">
        <p>Содержимое секции</p>
      </SectionContainer>,
    );

    // Якорь не задан — атрибута id у секции быть не должно
    expect(container.querySelector("section")).not.toHaveAttribute("id");
    expect(container.querySelectorAll("section p")).toHaveLength(1);
  });

  it("показывает действие справа от заголовка и свой класс секции", () => {
    const { container } = renderWithProviders(
      <SectionContainer
        title="Как сделать заказ"
        className="bg-cream-100"
        action={
          <Link href="/cakes">
            <span>Весь каталог</span>
          </Link>
        }
      >
        <p>Содержимое секции</p>
      </SectionContainer>,
    );

    expect(container.querySelector("section")).toHaveClass("bg-cream-100");
    expect(screen.getByRole("link", { name: "Весь каталог" })).toBeInTheDocument();
  });
});