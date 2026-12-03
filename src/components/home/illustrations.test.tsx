import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  CakeIllustration,
  DessertIllustration,
  GiftSetIllustration,
} from "./illustrations";
import { renderWithProviders } from "../../../test/utils";

/** Декоративные рисунки витрины: вместо фото там, где фото ещё нет */
const cases = [
  { name: "CakeIllustration", Component: CakeIllustration },
  { name: "DessertIllustration", Component: DessertIllustration },
  { name: "GiftSetIllustration", Component: GiftSetIllustration },
] as const;

describe("illustrations", () => {
  for (const { name, Component } of cases) {
    it(`${name}: рисует svg и скрыт от скринридера`, () => {
      const { container } = renderWithProviders(<Component />);

      const svg = container.querySelector("svg");
      expect(svg).not.toBeNull();
      expect(svg).toHaveAttribute("viewBox", "0 0 120 120");
      expect(svg).toHaveAttribute("aria-hidden", "true");
      // Размер приходит классом — без него атрибута width не появляется
      expect(svg).not.toHaveAttribute("width");
    });

    it(`${name}: принимает класс размера и позиции`, () => {
      const { container } = renderWithProviders(
        <Component className="h-12 w-12" />,
      );

      expect(container.querySelector("svg")).toHaveClass("h-12", "w-12");
    });
  }

  it("не выводит доступного текста — рисунки чисто декоративные", () => {
    renderWithProviders(<CakeIllustration />);
    expect(screen.queryByText(/\S/)).not.toBeInTheDocument();
  });
});