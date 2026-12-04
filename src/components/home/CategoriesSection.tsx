"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { publicGet } from "@/lib/api/http";
import type { CategoryItem } from "@/lib/api/types";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  CakeIllustration,
  DessertIllustration,
  GiftSetIllustration,
} from "./illustrations";
import { SectionContainer } from "./SectionContainer";

/** Иллюстрация категории по слагу: своя картинка вместо несуществующего фото */
const illustrations: Record<string, typeof CakeIllustration> = {
  torty: CakeIllustration,
  pirozhnye: DessertIllustration,
  podarochnye: GiftSetIllustration,
};

/** Сетка категорий каталога из публичного API */
export function CategoriesSection() {
  const { data, isLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => publicGet<CategoryItem[]>("/categories"),
    staleTime: 5 * 60_000,
  });

  return (
    <SectionContainer
      id="categories"
      tone="sunken"
      title="Категории"
      subtitle="Выберите повод — от классических тортов до подарочных наборов."
      action={
        <Link
          href="/cakes"
          className="text-blush-700 inline-flex items-center gap-1 text-sm font-medium hover:underline"
        >
          Весь каталог
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      }
    >
      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(data ?? []).map((category) => {
            const Illustration =
              illustrations[category.slug] ?? CakeIllustration;
            return (
              <Link
                key={category.id}
                href={`/cakes?categorySlug=${category.slug}`}
                className="group border-line-subtle rounded-card bg-surface shadow-card hover:shadow-raised flex items-center gap-4 border p-5 transition-shadow"
              >
                <span className="bg-cream-100 text-blush-700 flex h-16 w-16 shrink-0 items-center justify-center rounded-card">
                  <Illustration className="h-12 w-12" />
                </span>
                <span className="flex flex-col gap-1">
                  <span className="text-espresso group-hover:text-blush-700 font-serif text-lg font-semibold">
                    {category.title}
                  </span>
                  <span className="text-muted text-sm">
                    Смотреть подборку
                  </span>
                </span>
                <ArrowRight
                  className="text-blush-700 group-hover:translate-x-1 ml-auto h-5 w-5 shrink-0 transition-transform"
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </div>
      )}
    </SectionContainer>
  );
}
