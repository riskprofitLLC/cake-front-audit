import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ProductQuickAdd } from "./ProductQuickAdd";
import type { ProductCard as ProductCardType } from "@/lib/api/types";
import { renderWithProviders } from "../../../test/utils";
import { useCartStore } from "@/store/cart";

const product: ProductCardType = {
  id: "p-1",
  slug: "medovik",
  title: "Медовик классический",
  category: { id: "c-1", slug: "torty", title: "Торты" },
  pricePerKg: "2200.00",
  minWeightKg: "2.00",
  maxWeightKg: "8.00",
  bakingDays: 2,
  coverUrl: null,
  effectivePrepaymentPercent: 50,
};

/** Быстрое добавление из каталога: масса по минимуму товара, уведомление и счётчик */
describe("ProductQuickAdd", () => {
  it("добавляет торт с минимальной массой и сообщает об этом", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProductQuickAdd product={product} />);

    await user.click(
      screen.getByRole("button", {
        name: /Добавить «Медовик классический» в корзину/,
      }),
    );

    await waitFor(() => expect(useCartStore.getState().items).toHaveLength(1));
    expect(useCartStore.getState().items[0]).toMatchObject({
      slug: "medovik",
      weightKg: 2,
    });
    expect(screen.getByText("Торт добавлен в корзину")).toBeInTheDocument();
  });
});