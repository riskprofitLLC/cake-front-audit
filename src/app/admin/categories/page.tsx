"use client";

import { useState } from "react";
import { getApiErrorMessage } from "@/lib/api/client";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { CategoriesTable } from "@/components/admin/CategoriesTable";
import {
  useAdminCategories,
  useAdminProducts,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from "@/components/admin/queries";
import type { Category } from "@/lib/api/types";

/** Категории кабинета: таблица и инлайн-модалка создания и правки (F10) */
export default function AdminCategoriesPage() {
  const toast = useToast();
  const categoriesQuery = useAdminCategories();
  const productsQuery = useAdminProducts();
  const deleteCategory = useDeleteCategory();

  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Category | null>(null);

  const categories = categoriesQuery.data ?? [];

  // Число товаров в категории нужно, чтобы объяснить блокировку удаления
  const productCounts: Record<string, number> = {};
  for (const product of productsQuery.data?.items ?? []) {
    productCounts[product.category.id] =
      (productCounts[product.category.id] ?? 0) + 1;
  }

  async function remove(category: Category) {
    setDeletingId(category.id);
    try {
      await deleteCategory.mutateAsync(category.id);
      setToDelete(null);
      toast.show("Категория удалена", "success");
    } catch (error) {
      // Контракт отвечает 409, если в категории есть товары
      const status = (error as { response?: { status?: number } })?.response
        ?.status;
      const count = productCounts[category.id] ?? 0;
      toast.show(
        status === 409
          ? `Нельзя удалить: в категории «${category.title}» есть товары (${count}). Сначала перенесите или отправьте их в архив.`
          : getApiErrorMessage(error),
        "error",
      );
    } finally {
      setDeletingId(null);
    }
  }

  if (categoriesQuery.isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (categoriesQuery.isError) {
    return (
      <EmptyState
        title="Не удалось загрузить категории"
        description="Проверьте соединение и попробуйте снова."
        action={
          <Button
            variant="outline"
            type="button"
            onClick={() => void categoriesQuery.refetch()}
          >
            Повторить
          </Button>
        }
      />
    );
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button type="button" onClick={() => setEditing("new")}>
          Новая категория
        </Button>
      </div>

      {categories.length === 0 ? (
        <EmptyState
          title="Категорий пока нет"
          description="Создайте категорию, чтобы группировать торты в каталоге."
        />
      ) : (
        <CategoriesTable
          categories={categories}
          productCounts={productCounts}
          deletingId={deletingId}
          onEdit={setEditing}
          onDelete={setToDelete}
        />
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Удалить категорию?"
        description={
          toDelete
            ? `«${toDelete.title}» исчезнет из каталога. Если в ней есть товары, кондитерская попросит сначала перенести их.`
            : undefined
        }
        confirmLabel="Удалить"
        loading={deleteCategory.isPending}
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) void remove(toDelete);
        }}
      />

      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "Новая категория" : "Изменить категорию"}
      >
        {editing ? (
          <CategoryForm
            key={editing === "new" ? "new" : editing.id}
            mode={editing === "new" ? "create" : "edit"}
            categoryId={editing === "new" ? undefined : editing.id}
            initial={{
              title: editing === "new" ? "" : editing.title,
              slug: editing === "new" ? "" : editing.slug,
              sortOrder:
                editing === "new"
                  ? String(categories.length + 1)
                  : String(editing.sortOrder),
            }}
            onDone={() => setEditing(null)}
          />
        ) : null}
      </Dialog>
    </div>
  );
}

interface CategoryInitial {
  title: string;
  slug: string;
  sortOrder: string;
}

/** Форма создания и правки категории внутри модалки */
function CategoryForm({
  mode,
  categoryId,
  initial,
  onDone,
}: {
  mode: "create" | "edit";
  categoryId?: string;
  initial: CategoryInitial;
  onDone: () => void;
}) {
  const toast = useToast();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();

  const [title, setTitle] = useState(initial.title);
  const [slug, setSlug] = useState(initial.slug);
  const [sortOrder, setSortOrder] = useState(initial.sortOrder);
  const [formError, setFormError] = useState<string | null>(null);

  async function submit() {
    setFormError(null);
    if (title.trim().length < 2) {
      setFormError("Название от 2 символов");
      return;
    }
    const payload = {
      title: title.trim(),
      slug: slug.trim() || undefined,
      sortOrder: sortOrder.trim() === "" ? undefined : Number(sortOrder),
    };
    try {
      if (mode === "create") {
        await createCategory.mutateAsync(payload);
        toast.show("Категория создана", "success");
      } else {
        await updateCategory.mutateAsync({ id: categoryId ?? "", payload });
        toast.show("Категория обновлена", "success");
      }
      onDone();
    } catch (error) {
      setFormError(getApiErrorMessage(error));
    }
  }

  const pending = createCategory.isPending || updateCategory.isPending;

  return (
    <div className="grid gap-4">
      <div>
        <Label htmlFor="category-title" required>
          Название
        </Label>
        <Input
          id="category-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </div>
      <div>
        <Label htmlFor="category-slug">Адрес (slug)</Label>
        <Input
          id="category-slug"
          value={slug}
          placeholder="сгенерируется автоматически"
          onChange={(event) => setSlug(event.target.value)}
        />
      </div>
      <div>
        <Label htmlFor="category-order">Порядок</Label>
        <Input
          id="category-order"
          inputMode="numeric"
          value={sortOrder}
          onChange={(event) => setSortOrder(event.target.value)}
        />
      </div>
      {formError ? (
        <p role="alert" className="text-sm text-danger">
          {formError}
        </p>
      ) : null}
      <div className="flex justify-end gap-3">
        <Button variant="secondary" type="button" onClick={onDone}>
          Отмена
        </Button>
        <Button type="button" loading={pending} onClick={() => void submit()}>
          Сохранить
        </Button>
      </div>
    </div>
  );
}
