"use client";

import { use, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { adminApi } from "@/lib/api/adminClient";
import {
  ProductForm,
  type ProductInitialValues,
} from "@/components/admin/ProductForm";
import type { DraftMedia } from "@/components/admin/MediaUploader";
import { useAdminProducts } from "@/components/admin/queries";
import { readSavedProductFields } from "@/components/admin/productFields";
import type { AdminProductCard, ProductDetail } from "@/lib/api/types";

/** Редактор товара: /admin/products/new создаёт, /admin/products/:id правит (F9) */

// Контракт не отдаёт описание и медиа в списке кабинета — добираем из
// публичной карточки; для черновика остаются поля, сохранённые нами ранее.
type RichProduct = AdminProductCard & {
  description?: string;
  media?: DraftMedia[];
  prepaymentPercent?: number | null;
  sortOrder?: number;
};

const emptyValues: ProductInitialValues = {
  title: "",
  description: "",
  categoryId: "",
  bakingDays: "2",
  pricePerKg: "",
  minWeightKg: "",
  maxWeightKg: "",
  prepaymentPercent: "",
  sortOrder: "",
};
export default function AdminProductEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const isNew = id === "new";
  const productsQuery = useAdminProducts();

  const item = useMemo(
    () => productsQuery.data?.items.find((product) => product.id === id),
    [productsQuery.data, id],
  );

  // Публичная карточка даёт описание и медиа опубликованного товара
  const detailQuery = useQuery({
    queryKey: ["admin", "product-detail", item?.slug],
    enabled: Boolean(item?.slug),
    queryFn: async () => {
      try {
        const { data } = await adminApi.get<ProductDetail>(
          `/products/${item!.slug}`,
        );
        return data;
      } catch {
        return null;
      }
    },
  });

  if (isNew) {
    return (
      <div className="grid gap-5">
        <h2 className="font-serif text-h2">Новый торт</h2>
        <ProductForm mode="create" initial={emptyValues} initialMedia={[]} />
      </div>
    );
  }

  if (productsQuery.isLoading || (item && detailQuery.isLoading)) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (!item) {
    return (
      <EmptyState
        title="Товар не найден"
        description="Возможно, он был удалён. Вернитесь к списку товаров."
      />
    );
  }

  const rich = item as RichProduct;
  const detail = detailQuery.data ?? null;
  // Список кабинета не отдаёт описание, медиа и свой процент — добираем из
  // того, что редактор сохранил ранее (черновики и индивидуальная предоплата)
  const saved = readSavedProductFields(item.id);

  // undefined — процент товара неизвестен, null — общий из настроек
  const knownPercent =
    rich.prepaymentPercent !== undefined
      ? rich.prepaymentPercent
      : saved
        ? saved.prepaymentPercent
        : undefined;

  const initial: ProductInitialValues = {
    title: item.title,
    description:
      rich.description ?? detail?.description ?? saved?.description ?? "",
    categoryId: item.category.id,
    bakingDays: String(item.bakingDays),
    pricePerKg: String(Number(item.pricePerKg)),
    minWeightKg: item.minWeightKg ?? "",
    maxWeightKg: item.maxWeightKg ?? "",
    prepaymentPercent:
      knownPercent === null || knownPercent === undefined
        ? ""
        : String(knownPercent),
    // Только при известном значении разрешаем явно вернуть «общий из настроек»
    prepaymentLoaded: knownPercent !== undefined,
    sortOrder:
      rich.sortOrder === null || rich.sortOrder === undefined
        ? saved?.sortOrder === undefined
          ? ""
          : String(saved.sortOrder)
        : String(rich.sortOrder),
  };

  const initialMedia: DraftMedia[] =
    rich.media ??
    detail?.media.map((media) => ({
      url: media.url,
      mediaType: media.mediaType,
    })) ??
    saved?.media ??
    [];

  return (
    <div className="grid gap-5">
      <h2 className="font-serif text-h2">{item.title}</h2>
      <ProductForm
        mode="edit"
        productId={item.id}
        initial={initial}
        initialMedia={initialMedia}
      />
    </div>
  );
}
