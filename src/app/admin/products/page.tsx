"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { ProductsTable } from "@/components/admin/ProductsTable";
import {
  useAdminProducts,
  useArchiveProduct,
} from "@/components/admin/queries";
import type { AdminProductCard } from "@/lib/api/types";

/** Список товаров кабинета продавца (F9) */
export default function AdminProductsPage() {
  const router = useRouter();
  const { data, isLoading, isError } = useAdminProducts();
  const archive = useArchiveProduct();
  const toast = useToast();
  const [toArchive, setToArchive] = useState<AdminProductCard | null>(null);

  const products = data?.items ?? [];

  if (isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (isError) {
    return (
      <EmptyState
        title="Не удалось загрузить товары"
        description="Обновите страницу или попробуйте позже."
      />
    );
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button
          type="button"
          onClick={() => router.push("/admin/products/new")}
        >
          Новый торт
        </Button>
      </div>

      {products.length === 0 ? (
        <EmptyState
          title="Товаров пока нет"
          description="Добавьте первый торт — он появится на витрине после публикации."
          action={
            <Link
              href="/admin/products/new"
              className="bg-blush-500 hover:bg-blush-700 inline-flex h-11 items-center rounded-xl px-5 text-sm font-medium text-white"
            >
              Новый торт
            </Link>
          }
        />
      ) : (
        <ProductsTable
          products={products}
          archivingId={archive.isPending ? (archive.variables ?? null) : null}
          onArchive={setToArchive}
        />
      )}

      <ConfirmDialog
        open={Boolean(toArchive)}
        title="Отправить товар в архив?"
        description={
          toArchive
            ? `«${toArchive.title}» исчезнет с витрины, но останется в базе вместе со старыми заявками.`
            : undefined
        }
        confirmLabel="В архив"
        loading={archive.isPending}
        onCancel={() => setToArchive(null)}
        onConfirm={() => {
          if (!toArchive) return;
          archive.mutate(toArchive.id, {
            onSuccess: () => {
              setToArchive(null);
              toast.show("Торт отправлен в архив", "success");
            },
            onError: () => toast.show("Не удалось отправить в архив", "error"),
          });
        }}
      />
    </div>
  );
}
