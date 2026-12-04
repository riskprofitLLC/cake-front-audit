import Link from "next/link";
import { Clock3 } from "lucide-react";
import type { ProductCard as ProductCardType } from "@/lib/api/types";
import { formatMoney } from "@/lib/utils/money";
import { Badge } from "@/components/ui/Badge";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { ProductQuickAdd } from "./ProductQuickAdd";

/** Карточка каталога: фото 4:3 с зумом, категория, срок и цена за кг */
export function ProductCard({ product }: { product: ProductCardType }) {
  return (
    <div className="group rounded-card border-line-subtle shadow-card relative flex flex-col overflow-hidden border bg-surface transition-shadow hover:shadow-raised">
      <Link
        href={`/cakes/${product.slug}`}
        className="flex flex-1 flex-col"
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-surface-sunken">
          <ImageWithFallback
            src={product.coverUrl}
            alt={product.title}
            width={800}
            height={600}
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 45vw, 90vw"
            className="h-full w-full rounded-none object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06] motion-reduce:transition-none"
          />
          <Badge tone="pink" className="absolute left-2.5 top-2.5">
            {product.category.title}
          </Badge>
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-tightest rounded-full bg-surface/90 px-tight py-tightest text-xs text-espresso">
            <Clock3 aria-hidden="true" className="h-3.5 w-3.5" />
            {product.bakingDays} дн.
          </span>
        </div>
        <div className="flex flex-1 flex-col gap-tight p-3.5">
          <h3 className="text-espresso font-serif text-h3 font-semibold text-balance transition-colors group-hover:text-blush-deep">
            {product.title}
          </h3>
          <p className="mt-auto flex items-baseline justify-between gap-tight">
            <span className="money text-espresso font-serif text-h3 font-semibold">
              {formatMoney(product.pricePerKg)}
              <span className="text-sm font-normal text-subtle"> / кг</span>
            </span>
            {product.minWeightKg ? (
              <span className="text-xs text-subtle">
                от {product.minWeightKg} кг
              </span>
            ) : null}
          </p>
        </div>
      </Link>

      {/* Быстрое добавление живёт вне ссылки: иначе клик уходил бы в карточку */}
      <ProductQuickAdd product={product} />
    </div>
  );
}