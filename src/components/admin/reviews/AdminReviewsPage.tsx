"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { adminApi } from "@/lib/api/adminClient";
import type { AdminReviewItem, Page, ReviewStatus } from "@/lib/api/types";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs, type TabItem } from "@/components/ui/Tabs";
import { ReviewModerationRow } from "./ReviewModerationRow";

const REVIEWS_KEY = ["admin", "reviews"];

const tabs: TabItem[] = [
  { value: "PENDING", label: "На проверке" },
  { value: "APPROVED", label: "Одобренные" },
  { value: "REJECTED", label: "Отклонённые" },
];

/** Раздел «Отзывы» кабинета продавца: модерация по контракту (F15) */
export function AdminReviewsPage() {
  const [status, setStatus] = useState<ReviewStatus>("PENDING");

  const reviewsQuery = useQuery({
    queryKey: [...REVIEWS_KEY, status],
    queryFn: async () => {
      const { data } = await adminApi.get<Page<AdminReviewItem>>(
        `/admin/reviews?status=${status}`,
      );
      return data;
    },
  });

  const reviews = reviewsQuery.data?.items ?? [];

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button
          variant="outline"
          size="sm"
          type="button"
          loading={reviewsQuery.isFetching}
          onClick={() => reviewsQuery.refetch()}
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Обновить
        </Button>
      </div>

      <Tabs
        items={tabs}
        value={status}
        onChange={(value) => setStatus(value as ReviewStatus)}
      />

      <div className="grid gap-4">
        {reviewsQuery.isPending ? (
          <>
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </>
        ) : reviewsQuery.isError ? (
          <EmptyState
            title="Не удалось загрузить отзывы"
            description="Проверьте соединение и попробуйте снова."
            action={
              <Button variant="outline" type="button" onClick={() => reviewsQuery.refetch()}>
                Повторить
              </Button>
            }
          />
        ) : reviews.length === 0 ? (
          <EmptyState
            title={
              status === "PENDING"
                ? "Нет отзывов на проверке"
                : status === "APPROVED"
                  ? "Одобренных отзывов пока нет"
                  : "Отклонённых отзывов пока нет"
            }
            description={
              status === "PENDING"
                ? "Когда покупатель оставит отзыв о выполненной заявке, он появится здесь."
                : undefined
            }
          />
        ) : (
          reviews.map((review) => (
            <ReviewModerationRow key={review.id} review={review} />
          ))
        )}
      </div>
    </div>
  );
}