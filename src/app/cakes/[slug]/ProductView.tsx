"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarClock, Percent, ShoppingBag, Timer } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { PriceTag } from "@/components/ui/PriceTag";
import { useToast } from "@/components/ui/Toast";
import { Gallery } from "@/components/catalog/Gallery";
import { WeightSelector } from "@/components/catalog/WeightSelector";
import { defaultWeightKg } from "@/components/catalog/weight";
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
        <Skeleton className="aspect-[4/3] w-full rounded-card" />
        <div className="grid gap-snug">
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
  const { data: product, isPending, isError, refetch, isFetching } =
    useProduct(slug);
  const addItem = useCartStore((state) => state.addItem);
  const toast = useToast();
  const [cartOpen, setCartOpen] = useState(false);

  const [weightKg, setWeightKg] = useState<number | null>(null);
  const currentWeight = weightKg ?? (product ? defaultWeightKg(product) : 2);

  if (isPending) return <ProductSkeleton />;

  if (isError || !product) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <EmptyState
          title="Торт не найден"
          description="Возможно, товар снят с публикации или ссылка устарела."
          action={
            <div className="flex flex-wrap justify-center gap-snug">
              {/* Ошибку сети отличаем от отсутствия товара: даём повторить */}
              <Button
                type="button"
                variant="secondary"
                loading={isFetching}
                onClick={() => void refetch()}
              >
                Повторить
              </Button>
              <Link href="/cakes">
                <Button variant="secondary">В каталог</Button>
              </Link>
            </div>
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
      <nav aria-label="Хлебные крошки" className="text-muted mb-6 text-sm">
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
        <div className="grid gap-panel lg:sticky lg:top-6 lg:self-start">
          <div>
            <Badge tone="pink">{product.category.title}</Badge>
            <h1 className="text-espresso mt-snug font-serif text-h1 font-bold text-balance">
              {product.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-baseline gap-tight">
            <PriceTag value={product.pricePerKg} perKg />
            <span className="text-subtle text-sm">массу выбираете вы</span>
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

          <div className="rounded-card bg-surface-sunken p-card">
            <p className="text-subtle text-xs">Итого за выбранную массу</p>
            <p className="money text-espresso font-serif text-price font-bold">
              {formatMoney(total)}
            </p>
          </div>

          <dl className="grid gap-tight text-sm">
            <div className="flex items-center gap-tight">
              <Timer
                aria-hidden="true"
                className="text-blush-700 h-panel w-panel"
              />
              <dt className="text-muted">Срок изготовления</dt>
              <dd className="text-espresso ml-auto font-medium">
                {product.bakingDays} дн.
              </dd>
            </div>
            <div className="flex items-center gap-tight">
              <CalendarClock
                aria-hidden="true"
                className="text-blush-700 h-panel w-panel"
              />
              <dt className="text-muted">Ближайшая дата получения</dt>
              <dd className="text-espresso ml-auto font-medium">
                {formatRuFullDate(readyDate)}
              </dd>
            </div>
            {product.effectivePrepaymentPercent ? (
              <div className="flex items-center gap-tight">
                <Percent
                  aria-hidden="true"
                  className="text-blush-700 h-panel w-panel"
                />
                <dt className="text-muted">Предоплата (ориентир)</dt>
                <dd className="text-espresso ml-auto font-medium">
                  {formatMoney(prepayment)}
                </dd>
              </div>
            ) : null}
          </dl>

          {/* Одна кнопка на все экраны: на мобильном липкая панель снизу */}
          <div className="border-line-subtle fixed inset-x-0 bottom-0 z-40 flex items-center gap-snug border-t bg-surface px-panel py-2.5 lg:static lg:inset-auto lg:border-0 lg:bg-transparent lg:p-0">
            <span className="money text-espresso font-serif text-lg font-bold lg:hidden">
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

      <section className="mt-loose">
        {product.reviews.length > 0 ? (
          <div className="grid gap-snug">
            <RatingSummary reviews={product.reviews} />
            <ReviewsList reviews={product.reviews} />
          </div>
        ) : (
          /* Пустое состояние вместо пустого места под отзывами */
          <p className="text-muted rounded-card border border-line border-dashed bg-surface px-panel py-loose text-center text-sm">
            Отзывов пока нет — первым напишите вы после получения заказа.
          </p>
        )}
      </section>

      <RelatedProducts
        categorySlug={product.category.slug}
        excludeId={product.id}
      />

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}
