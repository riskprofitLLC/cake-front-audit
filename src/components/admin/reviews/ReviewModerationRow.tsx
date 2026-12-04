"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adminApi } from "@/lib/api/adminClient";
import type { AdminReviewItem } from "@/lib/api/types";
import { getApiErrorMessage } from "@/lib/api/client";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { RatingStarsDisplay } from "@/components/cabinet/RatingStars";
import { formatOrderDateTime } from "@/components/cabinet/dates";

const REVIEWS_KEY = ["admin", "reviews"];

/** Отзыв в модерации: оценка, текст и решение продавца (контракт PATCH /admin/reviews/:id) */
export function ReviewModerationRow({ review }: { review: AdminReviewItem }) {
  const toast = useToast();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (status: "APPROVED" | "REJECTED") => {
      const { data } = await adminApi.patch<AdminReviewItem>(
        `/admin/reviews/${review.id}`,
        { status },
      );
      return data;
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: REVIEWS_KEY });
      toast.show(
        updated.status === "APPROVED"
          ? "Отзыв одобрен и опубликован на странице торта"
          : "Отзыв отклонён",
        updated.status === "APPROVED" ? "success" : "info",
      );
    },
    onError: (error) => {
      toast.show(getApiErrorMessage(error), "error");
    },
  });

  return (
    <Card className="grid max-w-3xl gap-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <RatingStarsDisplay rating={review.rating} />
          <span className="text-sm font-medium text-espresso">
            {review.rating} из 5
          </span>
          <Badge
            tone={
              review.status === "APPROVED"
                ? "green"
                : review.status === "REJECTED"
                  ? "red"
                  : "gold"
            }
          >
            {review.status === "APPROVED"
              ? "Одобрен"
              : review.status === "REJECTED"
                ? "Отклонён"
                : "На проверке"}
          </Badge>
        </div>
        <span className="text-xs text-muted">{formatOrderDateTime(review.createdAt)}</span>
      </div>

      <p className="text-sm text-espresso">{review.text}</p>

      <dl className="grid gap-x-6 gap-y-1 text-xs text-muted sm:grid-cols-2">
        <div className="flex gap-2">
          <dt>Покупатель:</dt>
          <dd className="text-espresso">{review.customerEmail ?? "—"}</dd>
        </div>
        <div className="flex gap-2">
          <dt>Товар:</dt>
          <dd className="text-espresso">{review.productTitle ?? "—"}</dd>
        </div>
      </dl>

      <div className="flex flex-wrap gap-2">
        {review.status !== "APPROVED" ? (
          <Button
            size="sm"
            type="button"
            loading={mutation.isPending}
            onClick={() => mutation.mutate("APPROVED")}
          >
            Одобрить
          </Button>
        ) : null}
        {review.status !== "REJECTED" ? (
          <Button
            variant="secondary"
            size="sm"
            type="button"
            loading={mutation.isPending}
            onClick={() => mutation.mutate("REJECTED")}
          >
            Отклонить
          </Button>
        ) : null}
      </div>
    </Card>
  );
}