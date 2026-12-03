import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProductsTable } from "./ProductsTable";
import type { AdminProductCard } from "@/lib/api/types";

/** Таблица товаров: колонки не должны расходиться с шапкой */

const product: AdminProductCard = {
  id: "p-1",
  slug: "medovik",
  title: "Медовик классический",
  category: {
    id: "11111111-1111-4111-8111-111111111111",
    slug: "torty",
    title: "Торты",
  },
  coverUrl: null,
  pricePerKg: "2200.00",
  minWeightKg: "2.00",
  maxWeightKg: "8.00",
  bakingDays: 2,
  effectivePrepaymentPercent: 50,
  isPublished: true,
  archived: false,
};

describe("ProductsTable", () => {
  it("число ячеек строки совпадает с числом колонок шапки", () => {
    render(
      <ProductsTable
        products={[product, { ...product, id: "p-2", isPublished: false }]}
        onArchive={vi.fn()}
        archivingId={null}
      />,
    );

    const headers = screen.getAllByRole("columnheader");
    const rows = screen.getAllByRole("row").slice(1); // без строки шапки
    expect(headers).toHaveLength(6);
    for (const row of rows) {
      expect(row.querySelectorAll("td")).toHaveLength(headers.length);
    }
  });

  it("помечает состояние товара: опубликован, черновик, архив", () => {
    render(
      <ProductsTable
        products={[
          product,
          { ...product, id: "p-2", isPublished: false },
          { ...product, id: "p-3", isPublished: false, archived: true },
        ]}
        onArchive={vi.fn()}
        archivingId={null}
      />,
    );

    expect(screen.getByText("Опубликован")).toBeInTheDocument();
    expect(screen.getByText("Черновик")).toBeInTheDocument();
    expect(screen.getByText("Архив")).toBeInTheDocument();
  });
});
