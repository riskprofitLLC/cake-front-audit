"use client";

import { cn } from "@/lib/utils/cn";
import { useRef } from "react";

export interface TabItem {
  value: string;
  label: string;
  count?: number;
}

/** Табы-переключатели с управлением стрелками */
export function Tabs({
  items,
  value,
  onChange,
  className,
}: {
  items: TabItem[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  const listRef = useRef<HTMLDivElement>(null);

  // Стрелки переключают таб и уносят фокус за активным
  const move = (delta: number) => {
    const index = items.findIndex((item) => item.value === value);
    const next = items[(index + delta + items.length) % items.length];
    if (!next) return;
    onChange(next.value);
    listRef.current
      ?.querySelector<HTMLElement>(`[data-tab="${next.value}"]`)
      ?.focus();
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      className={cn("flex flex-wrap gap-2", className)}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            data-tab={item.value}
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.value)}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") move(1);
              if (event.key === "ArrowLeft") move(-1);
            }}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm transition-colors",
              active
                ? "border-line-strong bg-gold-100 text-espresso"
                : "border-line bg-surface text-muted hover:bg-cream-100",
            )}
          >
            {item.label}
            {item.count !== undefined ? (
              <span className="ml-1.5 text-xs text-muted">{item.count}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
