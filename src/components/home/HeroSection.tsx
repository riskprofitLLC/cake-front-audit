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
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { CakeIllustration } from "./illustrations";

/** Цифры первого экрана — только из API, без выдуманных значений (баг №15) */
interface CatalogStats {
  productsTotal: number;
  categoriesTotal: number;
  minPricePerKg: number | null;
  top: ProductCardType[];
}

/** Сколько тортов попадает в композицию первого экрана */
const HERO_CAKES = 3;

function useCatalogStats() {
  return useQuery({
    queryKey: ["catalog", "stats"],
    queryFn: async (): Promise<CatalogStats> => {
      const [cheapest, categories, top] = await Promise.all([
        publicGet<Page<ProductCardType>>("/products", {
          limit: 1,
          sort: "priceAsc",
        }),
        publicGet<CategoryItem[]>("/categories"),
        publicGet<Page<ProductCardType>>("/products", { limit: HERO_CAKES }),
      ]);
      return {
        productsTotal: cheapest.total,
        categoriesTotal: categories.length,
        minPricePerKg: cheapest.items[0]
          ? Number(cheapest.items[0].pricePerKg)
          : null,
        top: top.items.slice(0, HERO_CAKES),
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
        <p className="money text-blush-deep text-h2 font-serif font-bold">
          {value}
        </p>
      )}
      <p className="mt-tightest text-xs text-subtle sm:text-sm">{label}</p>
    </div>
  );
}

/** Композиция первого экрана: реальные фото тортов каталога вместо одного рисунка */
function HeroComposition({ cakes }: { cakes: ProductCardType[] }) {
  if (cakes.length === 0) {
    return (
      <div className="border-line-subtle rounded-panel shadow-card relative border bg-gradient-to-br from-surface-sunken to-blush-mist p-panel sm:p-loose">
        <CakeIllustration className="text-blush-deep mx-auto h-48 w-48 sm:h-64 sm:w-64" />
        <p className="text-muted mt-loose text-center text-sm">
          Каталог пополняется — скоро здесь появятся наши торты.
        </p>
      </div>
    );
  }

  const [main, ...rest] = cakes;

  return (
    <div className="relative">
      {/* Основная карточка композиции — её фото и есть LCP первого экрана */}
      <Link
        href={`/cakes/${main.slug}`}
        className="group border-line-subtle rounded-panel shadow-raised relative block overflow-hidden border bg-surface"
      >
        <ImageWithFallback
          src={main.coverUrl}
          alt={main.title}
          width={800}
          height={600}
          sizes="(min-width: 1024px) 40vw, 90vw"
          priority
          className="aspect-[4/3] w-full transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
        />
        <span className="absolute bottom-loose left-loose inline-flex items-center gap-tightest rounded-full bg-surface/95 px-tight py-tightest text-xs font-medium text-espresso shadow-card">
          <Clock className="text-blush-deep h-icon w-icon" aria-hidden="true" />
          {main.bakingDays} дн. ·{" "}
          {main.minWeightKg ? `от ${main.minWeightKg} кг` : "любая масса"}
        </span>
      </Link>

      {/* Две карточки поменьше придают первому экрану глубину */}
      <div className="mt-loose grid grid-cols-2 gap-loose">
        {rest.map((cake) => (
          <Link
            key={cake.id}
            href={`/cakes/${cake.slug}`}
            className="group border-line-subtle rounded-card shadow-card relative block overflow-hidden border bg-surface transition-shadow hover:shadow-raised"
          >
            <ImageWithFallback
              src={cake.coverUrl}
              alt={cake.title}
              width={400}
              height={300}
              sizes="(min-width: 1024px) 20vw, 45vw"
              className="aspect-[4/3] w-full transition-transform duration-500 ease-out group-hover:scale-[1.05] motion-reduce:transition-none"
            />
            <span className="block px-snug pt-snug text-xs font-medium text-espresso">
              <span className="block truncate">{cake.title}</span>
              <span className="money block pb-snug text-caption font-normal text-subtle">
                от {formatMoney(cake.pricePerKg)} / кг
              </span>
            </span>
          </Link>
        ))}
      </div>

      {/* На широких экранах подпись объясняет, что композиция кликабельна */}
      <p className="text-muted mt-loose hidden text-sm lg:block">
        Фото из каталога нажмите на торт чтобы открыть карточку и выбрать массу.
      </p>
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
    <section className="border-line-subtle from-surface-sunken via-surface-muted to-surface-muted relative overflow-hidden border-b bg-gradient-to-b">
      {/* Декоративное пятно фона: держим в правом верхнем углу, не залезая под шапку */}
      <div
        aria-hidden="true"
        className="bg-blush-mist pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full blur-3xl"
      />
      {/* Верхний отступ отделяет текст от шапки на 1.25rem, нижний сохраняет ритм секции */}
      <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-panel pt-card pb-loose lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
        <div>
          <p className="bg-blush-mist text-blush-deep inline-flex items-center gap-tight rounded-full px-snug py-tightest text-xs font-medium">
            <Sparkles className="h-icon w-icon" aria-hidden="true" />
            Авторские торты ручной работы
          </p>
          <h1 className="text-espresso mt-snug font-serif text-h1 font-bold text-balance">
            Торты на заказ из натуральных ингредиентов
          </h1>
          <p className="text-muted mt-snug max-w-prose text-lead">
            Цена за килограмм, масса выбирается вашим шагом, декор согласуем до
            начала работы. Соберите заявку за пару минут — продавец свяжется с
            вами и уточнит детали.
          </p>
          <div className="mt-loose flex flex-wrap gap-snug">
            <Link href="/cakes" className={buttonVariants({ size: "lg" })}>
              Смотреть каталог
              <ArrowRight className="h-icon w-icon" aria-hidden="true" />
            </Link>
            <Link
              href="/#how-to-order"
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              Как сделать заказ
            </Link>
          </div>
        </div>

        {/* Пока композиция грузится, держим форму будущего блока */}
        {data === undefined ? (
          <Skeleton className="aspect-[4/3] w-full rounded-panel" />
        ) : (
          <HeroComposition cakes={data.top} />
        )}
      </div>

      {/* Блок доверия считаем по каталогу — никаких придуманных цифр */}
      <div className="relative mx-auto w-full max-w-6xl px-panel pb-loose sm:pb-loose-lg">
        <dl className="grid grid-cols-2 gap-snug sm:grid-cols-3">
          <TrustStat value={productsLabel} label="товаров в каталоге" />
          <TrustStat value={categoriesLabel} label="категорий десертов" />
          <TrustStat value={priceLabel} label="цена за килограмм" />
        </dl>
        {/* Короткая сноска вместо канцелярита про «динамические показатели» */}
        <p className="mt-tightest text-xs text-subtle">
          Числа берём из каталога самих товаров. Самовывоз и доставка, оплата при
          получении.
        </p>
      </div>
    </section>
  );
}
