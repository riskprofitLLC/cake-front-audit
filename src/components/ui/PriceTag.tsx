import type { Money } from "@/lib/api/types";
import { formatMoney, formatPricePerKg } from "@/lib/utils/money";
import { cn } from "@/lib/utils/cn";

/** Цена за кг или итоговая сумма */
export function PriceTag({
  value,
  perKg = false,
  className,
}: {
  value: Money | number | null | undefined;
  perKg?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "font-serif text-h3 font-semibold tabular-nums text-espresso",
        className,
      )}
    >
      {perKg ? formatPricePerKg(value) : formatMoney(value)}
    </span>
  );
}
