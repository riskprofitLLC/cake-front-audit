import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ProductsTable } from "./ProductsTable";
import { CategoriesTable } from "./CategoriesTable";
import { mockCategories } from "@/lib/mock/fixtures";
import type { AdminProductCard } from "@/lib/api/types";
import { renderWithProviders } from "../../../test/utils";

/** Таблицы кабинета: товары с архивом и категории с числом товаров */

const product: AdminProductCard = {
  id: "p-1",
  slug: "medovik",
  title: "Медовик классический",
  category: mockCategories[0],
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
  it("показывает состояние товара и уводит в редактор", () => {
    renderWithProviders(
      <ProductsTable
        products={[product, { ...product, id: "p-2", isPublished: false, title: "Безе" }]}
        onArchive={() => {}}
        archivingId={null}
      />,
    );

    expect(screen.getByRole("link", { name: "Медовик классический" })).toHaveAttribute(
      "href",
      "/admin/products/p-1",
    );
    expect(screen.getByText("Опубликован")).toBeInTheDocument();
    expect(screen.getByText("Черновик")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Редактировать" })).toHaveLength(2);
  });

  it("архивирует товар и блокирует повторное нажатие", async () => {
    const user = userEvent.setup();
    const onArchive = vi.fn();
    const { rerender } = renderWithProviders(
      <ProductsTable products={[product]} onArchive={onArchive} archivingId={null} />,
    );

    await user.click(screen.getByRole("button", { name: "В архив" }));
    expect(onArchive).toHaveBeenCalledWith(product);

    // Пока идёт архивация кнопка недоступна и показывает прогресс
    rerender(
      <ProductsTable products={[product]} onArchive={onArchive} archivingId="p-1" />,
    );
    expect(screen.getByRole("button", { name: "Архивируем…" })).toBeDisabled();

    // Архивированный товар нельзя отправить в архив повторно
    rerender(
      <ProductsTable
        products={[{ ...product, archived: true, isPublished: false }]}
        onArchive={onArchive}
        archivingId={null}
      />,
    );
expect(screen.getByText("Архив")).toBeInTheDocument();
expect(screen.getByRole("button", { name: "В архив" })).toBeDisabled();
});
});

describe("CategoriesTable", () => {
it("показывает число товаров и пробрасывает действия", async () => {
const user = userEvent.setup();
const onEdit = vi.fn();
const onDelete = vi.fn();
renderWithProviders(
<CategoriesTable
categories={mockCategories}
productCounts={{ [mockCategories[0].id]: 4 }}
onEdit={onEdit}
onDelete={onDelete}
deletingId={null}
/>,
);

expect(within(screen.getByText("Торты").closest("tr") as HTMLElement).getByText("4")).toBeInTheDocument();
// У категории без товаров счётчик не показываем
expect(within(screen.getByText("Подарочные наборы").closest("tr") as HTMLElement).getByText("—")).toBeInTheDocument();

await user.click(screen.getAllByRole("button", { name: "Изменить" })[1]);
expect(onEdit).toHaveBeenCalledWith(mockCategories[1]);

await user.click(screen.getAllByRole("button", { name: "Удалить" })[0]);
expect(onDelete).toHaveBeenCalledWith(mockCategories[0]);
});

it("блокирует удаление на время запроса", async () => {
renderWithProviders(
<CategoriesTable
categories={mockCategories}
productCounts={{}}
onEdit={() => {}}
onDelete={() => {}}
deletingId={mockCategories[0].id}
/>,
);

await waitFor(() =>
expect(screen.getByRole("button", { name: "Удаляем…" })).toBeDisabled(),
);
});
});
