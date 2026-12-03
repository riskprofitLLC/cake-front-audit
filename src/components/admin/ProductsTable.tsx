"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { formatPricePerKg } from "@/lib/utils/money";
import type { AdminProductCard } from "@/lib/api/types";

/** Подпись поля строки на мобильном: на десктопе колонки подписаны шапкой */
function RowLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-muted mr-2 text-xs font-medium md:hidden">
      {children}
    </span>
  );
}

const rowClass =
  "border-line-subtle block border bg-surface p-4 not-last:mb-3 md:table-row md:p-0";

const cellClass = "block py-1 md:table-cell md:px-3 md:py-3";

/** Таблица товаров кабинета: превью, цена за кг, публикация и архив (F9) */
export function ProductsTable({
  products,
  onArchive,
  archivingId,
}: {
  products: AdminProductCard[];
  onArchive: (product: AdminProductCard) => void;
  archivingId: string | null;
}) {
  return (
    <div className="md:border-line-subtle md:overflow-x-auto md:rounded-card md:border md:bg-surface">
      <table className="w-full text-sm">
        <thead className="text-muted max-md:hidden md:table-header-group md:border-b md:text-left md:text-xs">
          <tr className="md:table-row">
            <th scope="col" className="px-3 py-3 font-medium">Фото</th>
            <th scope="col" className="px-3 py-3 font-medium">Название</th>
            <th scope="col" className="px-3 py-3 font-medium">Категория</th>
            <th scope="col" className="px-3 py-3 font-medium">Цена за кг</th>
            <th scope="col" className="px-3 py-3 font-medium">Состояние</th>
            <th scope="col" className="px-3 py-3 font-medium">
              <span className="sr-only">Действия</span>
            </th>
          </tr>
        </thead>
        <tbody className="md:table-row-group">
          {products.map((product) => (
            <tr key={product.id} className={rowClass}>
              <td className={cellClass}>
                <ImageWithFallback
                  src={product.coverUrl}
                  alt={product.title}
                  width={64}
                  height={64}
                  fallbackClassName="h-12 w-12 rounded-lg"
                  className="h-12 w-12 rounded-lg object-cover"
                />
              </td>
              <td className={cellClass}>
                <RowLabel>Товар</RowLabel>
                <Link
                  href={`/admin/products/${product.id}`}
                  className="text-blush-700 font-medium underline"
                >
                  {product.title}
                </Link>
              </td>
              <td className={cellClass}>
                <RowLabel>Категория</RowLabel>
                {product.category.title}
              </td>
              <td className={cellClass}>
                <RowLabel>Цена</RowLabel>
                <span className="whitespace-nowrap">
                  {formatPricePerKg(product.pricePerKg)}
                </span>
              </td>
              <td className={cellClass}>
                <RowLabel>Состояние</RowLabel>
                <div className="flex flex-wrap gap-1.5">
                  {product.archived ? (
                    <Badge tone="red">Архив</Badge>
                  ) : product.isPublished ? (
                    <Badge tone="green">Опубликован</Badge>
                  ) : (
                    <Badge tone="neutral">Черновик</Badge>
                  )}
                </div>
              </td>
              <td className={cellClass}>
                <div className="flex flex-wrap gap-2 md:justify-end">
                  <Link
                    href={`/admin/products/${product.id}`}
                    className="bg-cream-200 text-espresso inline-flex h-9 items-center rounded-control px-3 text-sm font-medium"
                  >
                    Редактировать
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    disabled={product.archived || archivingId === product.id}
                    onClick={() => onArchive(product)}
                  >
                    {archivingId === product.id ? "Архивируем…" : "В архив"}
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
