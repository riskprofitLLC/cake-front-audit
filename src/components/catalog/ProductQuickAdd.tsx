"use client";

import { ShoppingBag } from "lucide-react";
import type { ProductCard as ProductCardType } from "@/lib/api/types";
import { useCartStore } from "@/store/cart";
import { useToast } from "@/components/ui/Toast";
import { defaultWeightKg } from "./weight";

/**
 * Быстрое добавление торта в корзину из каталога: масса — минимальная по
 * товару, точный выбор остаётся в карточке.
 */
export function ProductQuickAdd({ product }: { product: ProductCardType }) {
  const addItem = useCartStore((state) => state.addItem);
  const toast = useToast();

  const handleAdd = () => {
    addItem({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      pricePerKg: product.pricePerKg,
      weightKg: defaultWeightKg(product),
      minWeightKg: product.minWeightKg,
      maxWeightKg: product.maxWeightKg,
      bakingDays: product.bakingDays,
      effectivePrepaymentPercent: product.effectivePrepaymentPercent,
    });
    toast.show("Торт добавлен в корзину", "success");
  };

  return (
    <button
      type="button"
      onClick={handleAdd}
      aria-label={`Добавить «${product.title}» в корзину`}
      className="border-line-subtle text-espresso rounded-card absolute right-2.5 bottom-2.5 flex h-10 w-10 items-center justify-center border bg-surface/95 shadow-card transition-opacity transition-transform hover:scale-105 focus-visible:opacity-100 active:scale-95 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 motion-reduce:transition-none"
    >
      <ShoppingBag className="h-icon w-icon" aria-hidden="true" />
    </button>
  );
}