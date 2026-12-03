"use client";

import { Select, type SelectOption } from "@/components/ui/Select";
import type { SortValue } from "./queries";

const sortOptions: SelectOption[] = [
  { value: "newest", label: "Сначала новые" },
  { value: "priceAsc", label: "Сначала дешевле" },
  { value: "priceDesc", label: "Сначала дороже" },
];

/** Сортировка каталога по цене за кг и новизне */
export function SortSelect({
  value,
  onChange,
}: {
  value: SortValue;
  onChange: (value: SortValue) => void;
}) {
  return (
    <Select
      aria-label="Сортировка"
      options={sortOptions}
      value={value}
      onChange={(event) => onChange(event.target.value as SortValue)}
      className="sm:w-52"
    />
  );
}