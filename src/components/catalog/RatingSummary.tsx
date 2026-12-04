import type { ProductReview } from "@/lib/api/types";

/** Сводка рейтинга товара: средняя оценка и распределение по звёздам */
export function RatingSummary({ reviews }: { reviews: ProductReview[] }) {
  if (reviews.length === 0) return null;

  const average =
    Math.round(
      (reviews.reduce((sum, review) => sum + review.rating, 0) /
        reviews.length) *
        10,
    ) / 10;
  const counts = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((review) => review.rating === star).length,
  }));

  return (
    <div className="border-line-subtle flex flex-wrap items-center gap-panel rounded-card border bg-surface p-panel">
      <div className="text-center">
        <p className="text-ink font-serif text-stat leading-none font-bold tabular-nums">
          {average}
        </p>
        <p className="text-subtle mt-tightest text-xs">
          {reviews.length}{" "}
          {reviews.length === 1
            ? "отзыв"
            : reviews.length < 5
              ? "отзыва"
              : "отзывов"}
        </p>
      </div>
      <ul className="grid flex-1 gap-1.5">
        {counts.map((row) => (
          <li key={row.star} className="flex items-center gap-tight text-xs">
            <span className="text-subtle w-loose">{row.star} ★</span>
            <span className="bg-surface-sunken h-1.5 flex-1 overflow-hidden rounded-full">
              <span
                className="bg-gold-500 block h-full rounded-full"
                style={{
                  width: `${
                    reviews.length ? (row.count / reviews.length) * 100 : 0
                  }%`,
                }}
              />
            </span>
            <span className="text-subtle w-loose text-right tabular-nums">
              {row.count}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
