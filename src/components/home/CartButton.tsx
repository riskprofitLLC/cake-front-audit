"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCartStore } from "@/store/cart";
import { useHydrated } from "@/hooks/useHydrated";
import { cn } from "@/lib/utils/cn";

/** Иконка корзины со счётчиком позиций: счётчик появляется только после гидрации */
export function CartButton({ className }: { className?: string }) {
  const count = useCartStore((state) => state.items.length);
  const hydrated = useHydrated();
  const visible = hydrated && count > 0;

  return (
    <Link
      href="/order"
      aria-label={visible ? `Корзина, позиций: ${count}` : "Корзина, пусто"}
      className={cn(
        "text-espresso hover:bg-cream-200 hover:text-blush-700 relative inline-flex h-10 w-10 items-center justify-center rounded-card transition-colors",
        className,
      )}
    >
      <ShoppingBag className="h-5 w-5" aria-hidden="true" />
      {visible ? (
        <span
          data-testid="cart-count"
          className="bg-blush-500 -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-micro font-semibold text-white"
        >
          {count}
        </span>
      ) : null}
    </Link>
  );
}
