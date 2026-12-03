import Link from "next/link";
import { Clock3 } from "lucide-react";
import type { ProductCard as ProductCardType } from "@/lib/api/types";
import { formatMoney } from "@/lib/utils/money";
import { Badge } from "@/components/ui/Badge";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";

/** Карточка каталога: фото 4:3 с зумом, категория, срок и цена за кг */
export function ProductCard({ product }: { product: ProductCardType }) {
  return (
    <Link
      href={`/cakes/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-cream-200 bg-white shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-cream-100">
        <ImageWithFallback
          src={product.coverUrl}
          alt={product.title}
          width={800}
          height={600}
          priority
          className="h-full w-full rounded-none object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.06] motion-reduce:transition-none"
        />
        <Badge tone="pink" className="absolute left-[10px] top-[10px]">
          {product.category.title}
        </Badge>
        <span className="absolute bottom-[10px] left-[10px] inline-flex items-center gap-[4px] rounded-full bg-white/90 px-[8px] py-[4px] text-xs text-ink-500">
          <Clock3 aria-hidden="true" className="h-[14px] w-[14px]" />
          {product.bakingDays} дн.
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-[8px] p-[14px]">
        <h3 className="font-serif text-lg font-semibold text-balance transition-colors group-hover:text-blush-700">
          {product.title}
        </h3>
        <p className="mt-auto flex items-baseline justify-between gap-[8px]">
          <span className="font-serif text-lg font-semibold tabular-nums text-ink-900">
            {formatMoney(product.pricePerKg)}
            <span className="text-sm font-normal text-ink-400"> / кг</span>
          </span>
          {product.minWeightKg ? (
            <span className="text-xs text-ink-400">
              от {product.minWeightKg} кг
            </span>
          ) : null}
        </p>
      </div>
    </Link>
  );
}