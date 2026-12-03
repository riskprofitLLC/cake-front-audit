"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils/cn";

export interface ProductTabItem {
  value: string;
  label: string;
  content: React.ReactNode;
}

/** Табы карточки товара: описание, состав и характеристики */
export function ProductTabs({ items }: { items: ProductTabItem[] }) {
  const [value, setValue] = useState(items[0]?.value);
  const baseId = useId();
  const active = items.find((item) => item.value === value) ?? items[0];

  return (
    <div className="grid gap-[12px]">
      <div
        role="tablist"
        aria-label="Описание и характеристики"
        className="flex flex-wrap gap-[8px]"
      >
        {items.map((item) => {
          const selected = item.value === active?.value;
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              id={`${baseId}-${item.value}-tab`}
              aria-selected={selected}
              aria-controls={`${baseId}-${item.value}-panel`}
              onClick={() => setValue(item.value)}
              className={cn(
                "rounded-full border px-[14px] py-[6px] text-sm transition-colors",
                selected
                  ? "border-gold-500 bg-gold-200/40 text-ink font-medium"
                  : "border-cream-300 text-ink hover:bg-cream-100 bg-white",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {active ? (
        <div
          role="tabpanel"
          id={`${baseId}-${active.value}-panel`}
          aria-labelledby={`${baseId}-${active.value}-tab`}
          className="border-cream-300 text-ink rounded-xl border bg-white p-[16px] text-sm"
        >
          {active.content}
        </div>
      ) : null}
    </div>
  );
}
