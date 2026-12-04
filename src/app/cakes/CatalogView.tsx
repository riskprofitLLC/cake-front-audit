"use client";

import { useEffect, useState } from "react";
import { ShoppingBag, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProductGrid } from "@/components/catalog/ProductGrid";
import { SearchInput } from "@/components/catalog/SearchInput";
import { CategoryChips } from "@/components/catalog/CategoryChips";
import { SortSelect } from "@/components/catalog/SortSelect";
import { CartDrawer } from "@/components/cart/CartDrawer";
import {
  useCategories,
  useProductsInfinite,
  type SortValue,
} from "@/components/catalog/queries";
import { useCartStore } from "@/store/cart";
import { useHydrated } from "@/hooks/useHydrated";

const DEBOUNCE_MS = 400;
const PAGE_LIMIT = 12;
const SORT_VALUES: SortValue[] = ["newest", "priceAsc", "priceDesc"];

// Подписи сортировки для чипа активного фильтра
const SORT_LABELS: Record<SortValue, string> = {
  newest: "Сначала новые",
  priceAsc: "Сначала дешевле",
  priceDesc: "Сначала дороже",
};

/** Сортировка из адреса: неизвестное значение отсекаем до умолчания */
function parseSort(value: string | null): SortValue {
  return SORT_VALUES.includes(value as SortValue)
    ? (value as SortValue)
    : "newest";
}

/** Скелетон карточки каталога — той же формы, что и карточка товара */
function CatalogSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="border-line-subtle grid gap-2.5 rounded-card border bg-surface p-3.5"
        >
          <Skeleton className="aspect-[4/3] w-full" />
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      ))}
    </div>
  );
}

/** Интерактивная часть каталога: фильтры, сортировка, «показать ещё», корзина */
export function CatalogView() {
  const [rawQuery, setRawQuery] = useState("");
  const [query, setQuery] = useState("");
  const [categorySlug, setCategorySlug] = useState<string | undefined>();
  const [sort, setSort] = useState<SortValue>("newest");
  const [cartOpen, setCartOpen] = useState(false);
  // Счётчик корзины показываем только после гидратации persist-стора
  const mounted = useHydrated();

  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  // Адресная строка фильтров на момент последней согласованности с состоянием
  const [syncedUrl, setSyncedUrl] = useState("");

  // Внешняя смена адреса (первый рендер после гидратации и кнопка «назад») идёт в состояние
  if (mounted && searchParams.toString() !== syncedUrl) {
    setSyncedUrl(searchParams.toString());
    const q = searchParams.get("q") ?? "";
    setRawQuery(q);
    setQuery(q);
    setCategorySlug(searchParams.get("categorySlug") ?? undefined);
    setSort(parseSort(searchParams.get("sort")));
  }

  // Дебаунс поиска: запрос уходит только после паузы в наборе
  useEffect(() => {
    const timer = setTimeout(() => setQuery(rawQuery.trim()), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [rawQuery]);

  // Любая правка фильтров сразу отражается в адресе ссылки
  useEffect(() => {
    if (!mounted) return;
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (categorySlug) params.set("categorySlug", categorySlug);
    if (sort !== "newest") params.set("sort", sort);
    const serialized = params.toString();
    // Адрес уже актуален — повторная замена только провоцирует лишний рендер
    if (serialized === searchParams.toString()) return;
    router.replace(serialized ? `${pathname}?${serialized}` : pathname, {
      scroll: false,
    });
  }, [query, categorySlug, sort, mounted, pathname, router, searchParams]);

  const categories = useCategories();
  const products = useProductsInfinite({
    q: query || undefined,
    categorySlug,
    sort,
    limit: PAGE_LIMIT,
  });

  const items = products.data?.pages.flatMap((page) => page.items) ?? [];
  const total = products.data?.pages[0]?.total ?? 0;
  const cartCount = useCartStore((state) => state.items.length);
  const hasFilters = Boolean(query || categorySlug || sort !== "newest");
  const activeCategory = categories.data?.find(
    (item) => item.slug === categorySlug,
  );

  const resetFilters = () => {
    setRawQuery("");
    setCategorySlug(undefined);
    setSort("newest");
  };

  return (
    <div className="grid gap-panel">
      {/* Панель фильтров каталога */}
      <div className="border-line-subtle grid gap-snug rounded-card border bg-surface p-3.5 shadow-card sm:p-panel">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="flex-1">
            <SearchInput value={rawQuery} onChange={setRawQuery} />
          </div>
          <SortSelect value={sort} onChange={setSort} />
        </div>

        <CategoryChips
          categories={categories.data}
          value={categorySlug}
          onChange={setCategorySlug}
        />

        {hasFilters ? (
          <div className="border-line-subtle flex flex-wrap items-center gap-tight border-t pt-snug">
            <span className="text-subtle text-xs">Активные фильтры:</span>
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setRawQuery("");
                  setQuery("");
                }}
                className="border-line-subtle bg-surface-sunken hover:text-blush-deep inline-flex items-center gap-1.5 rounded-full border px-2.5 py-tightest text-xs"
              >
                «{query}»
                <X aria-hidden="true" className="h-3.5 w-3.5" />
                <span className="sr-only">Убрать поиск</span>
              </button>
            ) : null}
            {activeCategory ? (
              <button
                type="button"
                onClick={() => setCategorySlug(undefined)}
                className="border-line-subtle bg-surface-sunken hover:text-blush-deep inline-flex items-center gap-1.5 rounded-full border px-2.5 py-tightest text-xs"
              >
                {activeCategory.title}
                <X aria-hidden="true" className="h-3.5 w-3.5" />
                <span className="sr-only">Убрать категорию</span>
              </button>
            ) : null}
            {sort !== "newest" ? (
              <button
                type="button"
                onClick={() => setSort("newest")}
                className="border-line-subtle bg-surface-sunken hover:text-blush-deep inline-flex items-center gap-1.5 rounded-full border px-2.5 py-tightest text-xs"
              >
                {SORT_LABELS[sort]}
                <X aria-hidden="true" className="h-3.5 w-3.5" />
                <span className="sr-only">Сбросить сортировку</span>
              </button>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetFilters}
            >
              Сбросить всё
            </Button>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-tight">
          <p aria-live="polite" className="text-subtle text-sm">
            {products.isPending
              ? "Загружаем каталог…"
              : total > 0
                ? `Найдено:
${total}`
                : ""}
          </p>
          {!products.isPending && items.length > 0 ? (
            <p aria-live="polite" className="text-subtle text-xs">
              Показано {items.length} из {total}
            </p>
          ) : null}
          <Button
            type="button"
            variant="secondary"
            onClick={() => setCartOpen(true)}
            aria-label={`Открыть корзину, позиций: ${cartCount}`}
          >
            <ShoppingBag className="h-4 w-4" />
            Корзина{mounted && cartCount > 0 ? ` (${cartCount})` : ""}
          </Button>
        </div>
      </div>

      {products.isPending ? (
        <CatalogSkeleton />
      ) : products.isError ? (
        /* Ошибка загрузки каталога: причина и действие «Повторить» */
        <EmptyState
          title="Каталог не загрузился"
          description="Не удалось получить список тортов. Проверьте связь и попробуйте снова."
          action={
            <Button
              type="button"
              variant="secondary"
              loading={products.isFetching}
              onClick={() => void products.refetch()}
            >
              Повторить
            </Button>
          }
        />
      ) : items.length > 0 ? (
        <>
          <ProductGrid products={items} />
          {products.hasNextPage ? (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="outline"
                loading={products.isFetchingNextPage}
                onClick={() => void products.fetchNextPage()}
              >
                Показать ещё
              </Button>
            </div>
          ) : null}
        </>
      ) : (
        <EmptyState
          title="Ничего не найдено"
          description="Попробуйте изменить запрос или выберите другую категорию."
          action={
            hasFilters ? (
              <Button type="button" variant="secondary" onClick={resetFilters}>
                Сбросить фильтры
              </Button>
            ) : undefined
          }
        />
      )}

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}
