"use client";

import { cn } from "@/lib/utils/cn";
import type { CategoryItem } from "@/lib/api/types";

/** Чипы категорий каталога: пустой slug = все товары */
export function CategoryChips({
  categories,
  value,
  onChange,
}: {
  categories?: CategoryItem[];
  value?: string;
  onChange: (slug: string | undefined) => void;
}) {
  const options: { slug?: string; title: string }[] = [
    { slug: undefined, title: "Все" },
    ...(categories ?? []),
  ];

  return (
    // На мобильном чипы скроллятся по горизонтали, на широких экранах переносятся
    <div
      role="group"
      aria-label="Категории"
      className="-mx-tightest flex flex-nowrap gap-2 overflow-x-auto px-tightest pb-tightest [scrollbar-width:none] sm:flex-wrap [&::-webkit-scrollbar]:hidden"
    >
      {options.map((option) => {
        const active = (option.slug ?? undefined) === (value ?? undefined);
        return (
          <button
            key={option.slug ?? "all"}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.slug)}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
              active
                ? "border-blush-500 bg-blush-100 text-blush-700"
                : "border-line bg-surface text-espresso hover:bg-surface-sunken",
            )}
          >
            {option.title}
          </button>
        );
      })}
    </div>
  );
}