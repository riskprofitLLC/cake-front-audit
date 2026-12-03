"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Clock, Sparkles } from "lucide-react";
import { publicGet } from "@/lib/api/http";
import type {
  CategoryItem,
  Page,
  ProductCard as ProductCardType,
} from "@/lib/api/types";
import { buttonVariants } from "@/components/ui/Button";
import { formatMoney } from "@/lib/utils/money";
import { Skeleton } from "@/components/ui/Skeleton";
import { CakeIllustration } from "./illustrations";

/** Цифры первого экрана — только из API, без выдуманных значений (баг №15) */
interface CatalogStats {
  productsTotal: number;
  categoriesTotal: number;
  minPricePerKg: number | null;
}

function useCatalogStats() {
  return useQuery({
    queryKey: ["catalog", "stats"],
    queryFn: async (): Promise<CatalogStats> => {
      const [cheapest, categories] = await Promise.all([
        publicGet<Page<ProductCardType>>("/products", {
          limit: 1,
          sort: "priceAsc",
        }),
        publicGet<CategoryItem[]>("/categories"),
      ]);
      return {
        productsTotal: cheapest.total,
        categoriesTotal: categories.length,
        minPricePerKg: cheapest.items[0]
          ? Number(cheapest.items[0].pricePerKg)
          : null,
      };
    },
    staleTime: 60_000,
  });
}

/** Одна цифра блока доверия: значение и подпись */
function TrustStat({ value, label }: { value: string | null; label: string }) {
  return (
    <div className="border-line-subtle rounded-card bg-surface/80 shadow-card border px-4 py-3 text-center backdrop-blur">
      {value === null ? (
        <Skeleton className="mx-auto h-7 w-16" />
      ) : (
        <p className="text-blush-700 text-h2 font-serif font-bold">{value}</p>
      )}
      <p className="text-ink-500 mt-1 text-xs sm:text-sm">{label}</p>
    </div>
  );
}

/** Первый экран витрины: оффер, два CTA и блок доверия на данных каталога */
export function HeroSection() {
  const { data } = useCatalogStats();

  const productsLabel =
    data === undefined
      ? null
      : data.productsTotal > 0
        ? String(data.productsTotal)
        : "—";
  const categoriesLabel =
    data === undefined || data.categoriesTotal === 0
      ? null
      : String(data.categoriesTotal);
  const priceLabel =
    data === undefined || data.minPricePerKg === null
      ? null
      : `от ${formatMoney(data.minPricePerKg)}`;

  return (
    <section className="border-line-subtle from-cream-100 via-cream-50 to-cream-50 relative overflow-hidden border-b bg-gradient-to-b">
      <div
        aria-hidden="true"
        className="bg-blush-100/70 pointer-events-none -top-24 -right-24 h-72 w-72 rounded-full blur-3xl"
      />
      <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:py-20 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="bg-blush-100 text-blush-700 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Авторские торты ручной работы
          </p>
          <h1 className="text-ink-900 text-h1 mt-4 font-serif font-bold text-balance">
            Торты на заказ из натуральных ингредиентов
          </h1>
          <p className="text-muted text-lead mt-4 max-w-2xl">
            Цена за килограмм, масса выбирается вашим шагом, декор согласуем до
            начала работы. Соберите заявку за пару минут — продавец свяжется с
            вами и уточнит детали.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/cakes" className={buttonVariants({ size: "lg" })}>
              Смотреть каталог
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/#how-to-order"
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              Как сделать заказ
            </Link>
          </div>
        </div>
        <div className="relative">
          <div className="border-line-subtle from-cream-100 to-blush-100 rounded-panel shadow-card relative border bg-gradient-to-br via-white p-6 sm:p-10">
            <CakeIllustration className="text-blush-700 mx-auto h-48 w-48 sm:h-64 sm:w-64" />
            <div className="text-ink-500 mt-6 flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="bg-surface shadow-card inline-flex items-center gap-1.5 rounded-full px-3 py-1.5">
                <Clock
                  className="text-blush-700 h-3.5 w-3.5"
                  aria-hidden="true"
                />
                Срок изготовления — в карточке торта
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-6xl px-4 pb-14 sm:pb-16">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <TrustStat value={productsLabel} label="товаров в каталоге" />
          <TrustStat value={categoriesLabel} label="категорий десертов" />
          <TrustStat value={priceLabel} label="цена за килограмм" />
        </dl>
        <p className="text-ink-400 mt-3 text-xs">
          Числа берём из каталога: опубликованные товары, категории и
          минимальная цена за килограмм. Самовывоз и доставка, оплата при
          получении.
        </p>
      </div>
    </section>
  );
}
