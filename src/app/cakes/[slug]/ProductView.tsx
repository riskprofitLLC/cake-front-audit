"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarClock, Percent, ShoppingBag, Timer } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { PriceTag } from "@/components/ui/PriceTag";
import { useToast } from "@/components/ui/Toast";
import { Gallery } from "@/components/catalog/Gallery";
import {
  WeightSelector,
  roundWeight,
} from "@/components/catalog/WeightSelector";
import { WeightPresets } from "@/components/catalog/WeightPresets";
import { ProductTabs } from "@/components/catalog/ProductTabs";
import { SpecsTable } from "@/components/catalog/SpecsTable";
import { RatingSummary } from "@/components/catalog/RatingSummary";
import { RelatedProducts } from "@/components/catalog/RelatedProducts";
import { AskQuestionLink } from "@/components/catalog/AskQuestionLink";
import { ReviewsList } from "@/components/catalog/ReviewsList";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { useProduct } from "@/components/catalog/queries";
import {
  addDays,
  formatRuFullDate,
  toIsoDate,
} from "@/app/order/DeliveryCalendar";
import { useCartStore } from "@/store/cart";
import { formatMoney } from "@/lib/utils/money";

/** Скелетон карточки товара той же сетки, что и содержимое */
function ProductSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <div className="grid gap-8 lg:grid-cols-2">
        <Skeleton className="aspect-[4/3] w-full rounded-xl" />
        <div className="grid gap-[12px]">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    </div>
  );
}

/** Интерактивная карточка товара: галерея, выбор массы, добавление в корзину */
export function ProductView({ slug }: { slug: string }) {
  const { data: product, isPending, isError } = useProduct(slug);
  const addItem = useCartStore((state) => state.addItem);
  const toast = useToast();
  const [cartOpen, setCartOpen] = useState(false);

  const defaultWeight = useMemo(() => {
    if (!product) return 2;
    const min = product.minWeightKg ? Number(product.minWeightKg) : undefined;
    const max = product.maxWeightKg ? Number(product.maxWeightKg) : undefined;
    // Стартовая масса — минимальная по товару, иначе типовые 2 кг
    return roundWeight(min ?? max ?? 2);
  }, [product]);

  const [weightKg, setWeightKg] = useState<number | null>(null);
  const currentWeight = weightKg ?? defaultWeight;

  if (isPending) return <ProductSkeleton />;

  if (isError || !product) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <EmptyState
          title="Торт не найден"
          description="Возможно, товар снят с публикации или ссылка устарела."
          action={
            <Link href="/cakes">
              <Button variant="secondary">В каталог</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const total = Number(product.pricePerKg) * currentWeight;
  // Ближайшая дата получения — сегодня плюс срок изготовления товара
  const readyDate = addDays(toIsoDate(new Date()), product.bakingDays);
  // Предоплата-ориентир: свой процент товара либо общий из настроек на странице заявки
  const prepayment =
    Math.round(
      ((total * (product.effectivePrepaymentPercent ?? 0)) / 100) * 100,
    ) / 100;

  const handleAdd = () => {
    addItem({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      pricePerKg: product.pricePerKg,
      weightKg: currentWeight,
      // Снапшот границ и сроков: корзина и заявка не грузят весь каталог
      minWeightKg: product.minWeightKg,
      maxWeightKg: product.maxWeightKg,
      bakingDays: product.bakingDays,
      effectivePrepaymentPercent: product.effectivePrepaymentPercent,
    });
    toast.show("Торт добавлен в корзину", "success");
    setCartOpen(true);
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 pb-[76px] lg:pb-10">
      <nav aria-label="Хлебные крошки" className="text-ink-500 mb-6 text-sm">
        <Link href="/cakes" className="hover:text-blush-700">
          Каталог
        </Link>
        <span aria-hidden="true"> / </span>
        <Link
          href={`/cakes?categorySlug=${product.category.slug}`}
          className="hover:text-blush-700"
        >
          {product.category.title}
        </Link>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2">
        <Gallery media={product.media} />

        {/* Правая колонка на широких экранах липкая и follows скролл */}
        <div className="grid gap-[16px] lg:sticky lg:top-6 lg:self-start">
          <div>
            <Badge tone="pink">{product.category.title}</Badge>
            <h1 className="text-ink-900 mt-[10px] font-serif text-3xl font-bold text-balance">
              {product.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-baseline gap-[8px]">
            <PriceTag value={product.pricePerKg} perKg />
            <span className="text-ink-400 text-sm">массу выбираете вы</span>
          </div>

          <WeightSelector
            minKg={product.minWeightKg ? Number(product.minWeightKg) : null}
            maxKg={product.maxWeightKg ? Number(product.maxWeightKg) : null}
            valueKg={currentWeight}
            onChange={setWeightKg}
          />
          <WeightPresets
            minKg={product.minWeightKg ? Number(product.minWeightKg) : null}
            maxKg={product.maxWeightKg ? Number(product.maxWeightKg) : null}
            valueKg={currentWeight}
            onChange={setWeightKg}
          />

          <div className="bg-cream-100 rounded-xl p-[14px]">
            <p className="text-ink-400 text-xs">Итого за выбранную массу</p>
            <p className="text-ink font-serif text-[26px] font-bold tabular-nums">
              {formatMoney(total)}
            </p>
          </div>

          <dl className="grid gap-[8px] text-sm">
            <div className="flex items-center gap-[8px]">
              <Timer
                aria-hidden="true"
                className="text-blush-700 h-[16px] w-[16px]"
              />
              <dt className="text-ink-500">Срок изготовления</dt>
              <dd className="text-ink-900 ml-auto font-medium">
                {product.bakingDays} дн.
              </dd>
            </div>
            <div className="flex items-center gap-[8px]">
              <CalendarClock
                aria-hidden="true"
                className="text-blush-700 h-[16px] w-[16px]"
              />
              <dt className="text-ink-500">Ближайшая дата получения</dt>
              <dd className="text-ink-900 ml-auto font-medium">
                {formatRuFullDate(readyDate)}
              </dd>
            </div>
            {product.effectivePrepaymentPercent ? (
              <div className="flex items-center gap-[8px]">
                <Percent
                  aria-hidden="true"
                  className="text-blush-700 h-[16px] w-[16px]"
                />
                <dt className="text-ink-500">Предоплата (ориентир)</dt>
                <dd className="text-ink-900 ml-auto font-medium">
                  {formatMoney(prepayment)}
                </dd>
              </div>
            ) : null}
          </dl>

          {/* Одна кнопка на все экраны: на мобильном липкая панель снизу */}
          <div className="border-cream-200 fixed inset-x-0 bottom-0 z-40 flex items-center gap-[12px] border-t bg-white px-[16px] py-[10px] lg:static lg:inset-auto lg:border-0 lg:bg-transparent lg:p-0">
            <span className="text-blush font-serif text-lg font-bold tabular-nums lg:hidden">
              {formatMoney(total)}
            </span>
            <Button
              size="lg"
              onClick={handleAdd}
              className="flex-1 lg:flex-none"
            >
              <ShoppingBag className="h-4 w-4" />В корзину
            </Button>
            <AskQuestionLink />
          </div>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="sr-only">Описание и характеристики</h2>
        <ProductTabs
          items={[
            {
              value: "description",
              label: "Описание",
              content: (
                <p className="text-ink whitespace-pre-line">
                  {product.description}
                </p>
              ),
            },
            {
              value: "specs",
              label: "Характеристики",
              content: <SpecsTable product={product} />,
            },
          ]}
        />
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-semibold">Отзывы</h2>
        <div className="mt-[16px] grid gap-[16px]">
          <RatingSummary reviews={product.reviews} />
          <ReviewsList reviews={product.reviews} />
        </div>
      </section>

      <RelatedProducts
        categorySlug={product.category.slug}
        excludeId={product.id}
      />

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}
