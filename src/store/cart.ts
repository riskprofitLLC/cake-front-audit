import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/** Корзина витрины: позиции с снапшотом названия, цены и границ товара */

import type { Money } from "@/lib/api/types";

export interface CartItem {
  productId: string;
  slug: string;
  /** Снапшот названия на момент добавления */
  title: string;
  /** Снапшот цены за кг на момент добавления */
  pricePerKg: string;
  weightKg: number;
  /** Снапшот границ массы товара — для позиций из корзин старого формата */
  minWeightKg?: Money | null;
  maxWeightKg?: Money | null;
  /** Снапшот срока изготовления и процента предоплаты товара */
  bakingDays?: number;
  effectivePrepaymentPercent?: number | null;	
}

export interface CartState {  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (productId: string) => void;
  setWeight: (productId: string, weightKg: number) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      addItem: (item) =>
        set((state) => {
          const existing = state.items.find((i) => i.productId === item.productId);
          // Повторное добавление того же товара заменяет вес, а не дублирует строку
          const items = existing
            ? state.items.map((i) =>
                i.productId === item.productId ? { ...item } : i,
              )
            : [...state.items, item];
          return { items };
        }),
      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((i) => i.productId !== productId),
        })),
      setWeight: (productId, weightKg) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.productId === productId ? { ...i, weightKg } : i,
          ),
        })),
      clear: () => set({ items: [] }),
    }),
    {
      name: "cake-cart",
      storage:
        typeof window === "undefined"
          ? undefined
          : createJSONStorage(() => localStorage),
    },
  ),
);

/** Сумма корзины без доставки: цена за кг × масса по каждой позиции */
export function cartCakesTotal(items: CartItem[]): number {
  return items.reduce(
    (sum, item) => sum + Number(item.pricePerKg) * item.weightKg,
    0,
  );
}

/** Максимальный минимальный срок изготовления по товарам корзины */
export function cartMaxBakingDays(
  items: CartItem[],
  bakingDaysByProduct: Record<string, number>,
): number {
  return items.reduce(
    (max, item) => Math.max(max, bakingDaysByProduct[item.productId] ?? 0),
    0,
  );
}
