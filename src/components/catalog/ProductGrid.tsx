import type { ProductCard as ProductCardType } from "@/lib/api/types";
import { ProductCard } from "./ProductCard";

/** Сетка карточек каталога */
export function ProductGrid({ products }: { products: ProductCardType[] }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
