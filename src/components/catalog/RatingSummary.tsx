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
    <div className="border-cream-200 flex flex-wrap items-center gap-[16px] rounded-xl border bg-white p-[16px]">
      <div className="text-center">
        <p className="text-ink font-serif text-[32px] leading-none font-bold tabular-nums">
          {average}
        </p>
        <p className="text-ink-400 mt-[4px] text-xs">
          {reviews.length}{" "}
          {reviews.length === 1
            ? "отзыв"
            : reviews.length < 5
              ? "отзыва"
              : "отзывов"}
        </p>
      </div>
      <ul className="grid flex-1 gap-[6px]">
        {counts.map((row) => (
          <li key={row.star} className="flex items-center gap-[8px] text-xs">
            <span className="text-ink-400 w-[24px]">{row.star} ★</span>
            <span className="bg-cream-100 h-[6px] flex-1 overflow-hidden rounded-full">
              <span
                className="bg-gold-500 block h-full rounded-full"
                style={{
                  width: `${
                    reviews.length ? (row.count / reviews.length) * 100 : 0
                  }%`,
                }}
              />
            </span>
            <span className="text-ink-400 w-[24px] text-right tabular-nums">
              {row.count}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
