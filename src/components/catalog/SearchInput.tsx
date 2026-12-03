"use client";

import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/Input";

/** Поле поиска по каталогу с кнопкой очистки */
export function SearchInput({
  value,
  onChange,
  placeholder = "Поиск по названию или составу",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="relative">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
      />
      <Input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label="Поиск по каталогу"
        className="pl-9 pr-9"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Очистить поиск"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-400 hover:bg-cream-200 hover:text-ink-700"
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}