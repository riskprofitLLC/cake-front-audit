"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Quote, Star } from "lucide-react";
import { publicGet } from "@/lib/api/http";
import type {
  Page,
  ProductCard as ProductCardType,
  ProductDetail,
} from "@/lib/api/types";
import { Skeleton } from "@/components/ui/Skeleton";
import { SectionContainer } from "./SectionContainer";

/** Отзыв с привязкой к товару для показа на витрине */
interface SiteReview {
  id: string;
  rating: number;
  text: string;
  customerName: string;
  productTitle: string;
}

/**
 * Контракт v1 не отдаёт сводку отзывов: одобренные отзывы лежат только внутри
 * ProductDetail, поэтому собираем их по товарам подборки. Чтобы не плодить
 * запросы, идём по товарам по очереди и останавливаемся, как только набрали
 * нужное число отзывов. Это отзывы о товарах подборки, а не все отзывы сайта.
 */
const REVIEWS_SOURCE_LIMIT = 6;
const REVIEWS_SHOW_LIMIT = 3;

/** Звёзды рейтинга отзыва */
function Rating({ value }: { value: number }) {
  return (
    <span
      className="flex items-center gap-0.5"
      aria-label={`Оценка ${value} из 5`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={
            star <= value
              ? "fill-gold-500 text-gold-500 h-4 w-4"
              : "text-cream-300 h-4 w-4"
          }
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

/** Отзывы покупателей: только одобренные продавцом (из ProductDetail) */
export function ReviewsSection() {
  const { data, isLoading } = useQuery({
    queryKey: ["reviews", "approved"],
    queryFn: async (): Promise<SiteReview[]> => {
      const list = await publicGet<Page<ProductCardType>>("/products", {
        limit: REVIEWS_SOURCE_LIMIT,
      });
      const reviews: SiteReview[] = [];
      for (const product of list.items) {
        if (reviews.length >= REVIEWS_SHOW_LIMIT) break;
        const detail = await publicGet<ProductDetail>(
          `/products/${product.slug}`,
        );
        for (const review of detail.reviews) {
          if (reviews.length >= REVIEWS_SHOW_LIMIT) break;
          reviews.push({
            id: review.id,
            rating: review.rating,
            text: review.text,
            customerName: review.customerName,
            productTitle: detail.title,
          });
        }
      }
      return reviews;
    },
    staleTime: 60_000,
  });

  return (
    <SectionContainer
      id="reviews"
      title="Отзывы покупателей"
      subtitle="Публикуем только отзывы о полученных заказах — их проверяет продавец."
    >
      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : data && data.length > 0 ? (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.map((review) => (
              <figure
                key={review.id}
                className="border-line-subtle rounded-card bg-surface shadow-card flex flex-col gap-3 border p-5"
              >
                <Quote className="text-blush-700 h-6 w-6" aria-hidden="true" />
                <blockquote className="text-ink-500 text-sm">
                  {review.text}
                </blockquote>
                <figcaption className="text-ink-400 mt-1 flex items-center justify-between gap-3 text-xs">
                  <span className="font-medium">{review.customerName}</span>
                  <Rating value={review.rating} />
                </figcaption>
                <Link
                  href="/cakes"
                  className="text-blush-700 hover :underline text-xs font-medium"
                >
                  {review.productTitle}
                </Link>
              </figure>
            ))}
          </div>
          {/* Честная подпись: показываем не все отзывы, а отзывы о товарах подборки */}
          <p className="text-ink-400 mt-6 text-center text-xs">
            Показываем отзывы о товарах из подборки витрины. Отзывы каждого
            торта — в его карточке в{" "}
            <Link
              href="/cakes"
              className="text-blush-700 hover :underline font-medium"
            >
              каталоге
            </Link>
            .
          </p>
        </>
      ) : (
        // Заглушка пока никто не оставил одобренный отзыв
        <p className="border-line bg-cream-100/60 text-ink-500 rounded-card border border-dashed px-6 py-12 text-center text-sm">
          Отзывов пока нет — первым напишите вы после получения заказа.
        </p>
      )}
    </SectionContainer>
  );
}
