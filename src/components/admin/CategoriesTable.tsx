"use client";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { Category } from "@/lib/api/types";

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

/** Таблица категорий кабинета с числом товаров (F10) */
export function CategoriesTable({
  categories,
  productCounts,
  onEdit,
  onDelete,
  deletingId,
}: {
  categories: Category[];
  productCounts: Record<string, number>;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
  deletingId: string | null;
}) {
  return (
    <div className="md:border-line-subtle md:overflow-x-auto md:rounded-card md:border md:bg-surface">
      <table className="w-full text-sm">
        <thead className="text-muted max-md:hidden md:table-header-group md:border-b md:text-left md:text-xs">
          <tr className="md:table-row">
            <th scope="col" className="px-3 py-3 font-medium">Название</th>
            <th scope="col" className="px-3 py-3 font-medium">Адрес (slug)</th>
            <th scope="col" className="px-3 py-3 font-medium">Порядок</th>
            <th scope="col" className="px-3 py-3 font-medium">Товаров</th>
            <th scope="col" className="px-3 py-3 font-medium">
              <span className="sr-only">Действия</span>
            </th>
          </tr>
        </thead>
        <tbody className="md:table-row-group">
          {categories.map((category) => (
            <tr key={category.id} className={rowClass}>
              <td className={cellClass}>
                <RowLabel>Название</RowLabel>
                <span className="font-medium">{category.title}</span>
              </td>
              <td className={cellClass}>
                <RowLabel>Адрес</RowLabel>
                <span className="text-muted">{category.slug}</span>
              </td>
              <td className={cellClass}>
                <RowLabel>Порядок</RowLabel>
                {category.sortOrder}
              </td>
              <td className={cellClass}>
                <RowLabel>Товаров</RowLabel>
                {productCounts[category.id] ? (
                  <Badge tone="neutral">{productCounts[category.id]}</Badge>
                ) : (
                  <span className="text-muted">—</span>
                )}
              </td>
              <td className={cellClass}>
                <div className="flex flex-wrap gap-2 md:justify-end">
                  <Button
                    variant="secondary"
                    size="sm"
                    type="button"
                    onClick={() => onEdit(category)}
                  >
                    Изменить
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    disabled={deletingId === category.id}
                    onClick={() => onDelete(category)}
                  >
                    {deletingId === category.id ? "Удаляем…" : "Удалить"}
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
