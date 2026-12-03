"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { publicGet } from "@/lib/api/http";
import type { Page, ProductCard as ProductCardType } from "@/lib/api/types";
import { ProductGrid } from "@/components/catalog/ProductGrid";
import { Skeleton } from "@/components/ui/Skeleton";
import { SectionContainer } from "./SectionContainer";

/** Сколько тортов показываем в блоке популярных */
const POPULAR_COUNT = 3;

/** Популярные торты: первые товары списка API (порядок sortOrder задаёт бэкенд) */
export function PopularCakesSection() {
  const { data, isLoading } = useQuery({
    queryKey: ["products", "popular"],
    queryFn: async () => {
      const response = await publicGet<Page<ProductCardType>>("/products", {
        limit: POPULAR_COUNT,
      });
      return response.items.slice(0, POPULAR_COUNT);
    },
    staleTime: 60_000,
  });

  return (
    <SectionContainer
      id="popular"
      title="Популярные торты"
      subtitle="Хиты заказов — проверенные рецепты, которые заказывают снова и снова."
      action={
        <Link
          href="/cakes"
          className="text-blush-700 inline-flex items-center gap-1 text-sm font-medium hover:underline"
        >
          Все торты
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      }
    >
      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-80" />
          ))}
        </div>
      ) : (
        <ProductGrid products={data ?? []} />
      )}
    </SectionContainer>
  );
}
