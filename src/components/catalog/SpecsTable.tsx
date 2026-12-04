import type { ProductDetail } from "@/lib/api/types";
import { formatMoney } from "@/lib/utils/money";

/** Спецификация товара: состав, срок изготовления, цена и границы массы */
export function SpecsTable({ product }: { product: ProductDetail }) {
  const rows: { term: string; value: string }[] = [
    { term: "Срок изготовления", value: `${product.bakingDays} дн.` },
    { term: "Цена", value: `${formatMoney(product.pricePerKg)}/кг` },
  ];
  if (product.minWeightKg || product.maxWeightKg) {
    rows.push({
      term: "Масса заказа",
      value: `${product.minWeightKg ?? "любая"}–${product.maxWeightKg ?? "любая"} кг`,
    });
  }

  return (
    <div className="grid gap-4 rounded-panel border border-line-subtle bg-surface p-5">
      <div>
        <h2 className="font-serif text-lg font-semibold">Состав и описание</h2>
        <p className="mt-2 whitespace-pre-line text-sm text-espresso">{product.description}</p>
      </div>
      <dl className="grid gap-2 text-sm">
        {rows.map((row) => (
          <div key={row.term} className="flex justify-between gap-4 border-t border-line-subtle pt-2">
            <dt className="text-muted">{row.term}</dt>
            <dd className="text-right font-medium text-espresso">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}