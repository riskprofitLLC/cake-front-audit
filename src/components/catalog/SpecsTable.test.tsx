import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SpecsTable } from "./SpecsTable";
import type { ProductDetail } from "@/lib/api/types";
import { renderWithProviders } from "../../../test/utils";

/** Спецификация товара: состав, срок, цена и границы массы */

// ProductDetail = ProductCard + описание, медиа и одобренные отзывы (API-CONTRACT.md)
const base: ProductDetail = {
  id: "p-1",
  slug: "medovik",
  title: "Медовик классический",
  description: "Тонкие медовые коржи",
  category: { id: "c-1", slug: "torty", title: "Торты" },
  coverUrl: null,
  pricePerKg: "2200.00",
  minWeightKg: null,
  maxWeightKg: null,
  bakingDays: 2,
  effectivePrepaymentPercent: 50,
  media: [],
  reviews: [],
};

describe("SpecsTable", () => {
  it("показывает состав, срок и цену за кг", () => {
    renderWithProviders(<SpecsTable product={base} />);

    expect(screen.getByText("Тонкие медовые коржи")).toBeInTheDocument();
    expect(screen.getByText("2 дн.")).toBeInTheDocument();
    expect(screen.getByText(/2\s?200.*\/кг/)).toBeInTheDocument();
    // Без границ массы строка «Масса заказа» не нужна
    expect(screen.queryByText("Масса заказа")).toBeNull();
  });

  it("с обеими границами массы показывает диапазон", () => {
    renderWithProviders(
      <SpecsTable product={{ ...base, minWeightKg: "2.00", maxWeightKg: "8.00" }} />,
    );

    expect(screen.getByText("Масса заказа")).toBeInTheDocument();
    expect(screen.getByText("2.00–8.00 кг")).toBeInTheDocument();
  });

  it("с одной границей массы подставляет «любая»", () => {
    renderWithProviders(
      <SpecsTable product={{ ...base, minWeightKg: "3.00" }} />,
    );

    expect(screen.getByText("3.00–любая кг")).toBeInTheDocument();
  });
});

describe("SpecsTable одна граница", () => {
  it("с одной максимальной массой подставляет «любая» снизу", () => {
    renderWithProviders(
      <SpecsTable product={{ ...base, maxWeightKg: "8.00" }} />,
    );

    expect(screen.getByText("любая–8.00 кг")).toBeInTheDocument();
  });
});
