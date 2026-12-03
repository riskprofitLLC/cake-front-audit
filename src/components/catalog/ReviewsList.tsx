import type { ProductReview } from "@/lib/api/types";

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** Одобренные отзывы о товаре */
export function ReviewsList({ reviews }: { reviews: ProductReview[] }) {
  if (reviews.length === 0) return null;

  return (
    <section className="mt-12">
      <h2 className="font-serif text-2xl font-semibold">Отзывы</h2>
      <ul className="mt-5 grid gap-4">
        {reviews.map((review) => (
          <li key={review.id} className="rounded-2xl border border-cream-200 bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="font-medium text-ink-900">{review.customerName}</span>
              <span aria-label={`Оценка ${review.rating} из 5`} className="text-gold-500">
                {"★".repeat(review.rating)}
                <span className="text-cream-300">{"★".repeat(5 - review.rating)}</span>
              </span>
            </div>
            <p className="mt-2 text-sm text-ink-700">{review.text}</p>
            <time className="mt-2 block text-xs text-ink-400" dateTime={review.createdAt}>
              {dateFormatter.format(new Date(review.createdAt))}
            </time>
          </li>
        ))}
      </ul>
    </section>
  );
}