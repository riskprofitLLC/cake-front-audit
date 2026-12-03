"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils/cn";

/** Звёзды рейтинга отзыва: показ и выбор оценки */
export function RatingStarsDisplay({ rating }: { rating: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`Оценка ${rating} из 5`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          aria-hidden="true"
          className={cn(
            "h-4 w-4",
            star <= rating ? "fill-gold-500 text-gold-700" : "text-cream-300",
          )}
        />
      ))}
    </span>
  );
}

export function RatingStarsInput({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div role="radiogroup" aria-label="Оценка отзыва" className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= value;
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} из 5`}
            onClick={() => onChange(star)}
            className="rounded p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
          >
            <Star
              aria-hidden="true"
              className={cn(
                "h-7 w-7 transition-colors",
                active ? "fill-gold-500 text-gold-700" : "text-cream-300 hover:text-gold-500",
              )}
            />
          </button>
        );
      })}
    </div>
  );
}