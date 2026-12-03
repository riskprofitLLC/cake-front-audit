"use client";

import { ProductGrid } from "@/components/catalog/ProductGrid";
import { useRelatedProducts } from "./queries";

/** Связанные товары той же категории, кроме открытого */
export function RelatedProducts({
  categorySlug,
  excludeId,
}: {
  categorySlug?: string;
  excludeId: string;
}) {
  const { data, isPending } = useRelatedProducts(categorySlug);
  const related = (data?.items ?? []).filter((item) => item.id !== excludeId).slice(0, 3);

  if (isPending || related.length === 0) return null;

  return (
    <section className="mt-12">
      <h2 className="font-serif text-2xl font-semibold">Похожие товары</h2>
      <div className="mt-5">
        <ProductGrid products={related} />
      </div>
    </section>
  );
}