"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { getApiErrorMessage } from "@/lib/api/client";
import type { CustomerReview, MyOrderDetail } from "@/lib/api/types";
import { formatMoney, formatPricePerKg, toNumber } from "@/lib/utils/money";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { CancelOrderButton } from "./CancelOrderButton";
import { formatOrderDate, formatOrderDateTime } from "./dates";
import {
  contactMethodLabels,
  deliveryMethodLabels,
  reviewStatusLabels,
} from "./labels";
import { RatingStarsDisplay } from "./RatingStars";
import { StatusTimeline } from "./StatusTimeline";
import { RepeatOrderButton } from "./RepeatOrderButton";
import { ReviewForm } from "./ReviewForm";
import { isUnauthorized } from "./sessionGuard";
import { cabinetGet } from "@/lib/api/http";

/** Заявка покупателя: состав, разбивка сумм, фото торта и отзыв (F15) */
export function OrderDetailPage({ orderId }: { orderId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated, hydrated } = useCustomerAuth();

  useEffect(() => {
    if (hydrated && !isAuthenticated) {
      router.replace(`/login?next=/cabinet/orders/${orderId}`);
    }
  }, [hydrated, isAuthenticated, orderId, router]);

  const orderQuery = useQuery({
    queryKey: ["cabinet", "order", orderId],
    queryFn: async () => {
      const response = await cabinetGet<MyOrderDetail>(`/orders/my/${orderId}`);
      return response.data;
    },
    enabled: hydrated && isAuthenticated,
  });

  // Просроченная сессия покупателя — снова на вход по коду
  useEffect(() => {
    if (isUnauthorized(orderQuery.error)) {
      router.replace(`/login?next=/cabinet/orders/${orderId}`);
    }
  }, [orderQuery.error, orderId, router]);

  if (!hydrated || !isAuthenticated) {
    return (
      <Card>
        <CardTitle>Заявка</CardTitle>
        <p className="mt-1 text-sm text-muted">Проверяем вход…</p>
      </Card>
    );
  }

  if (orderQuery.isPending) {
    return (
      <div className="grid gap-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (orderQuery.isError || !orderQuery.data) {
    return (
      <EmptyState
        title="Заявка не найдена"
        description={getApiErrorMessage(orderQuery.error)}
        action={
          <div className="flex gap-3">
            <Link href="/cabinet">
              <Button variant="secondary" type="button">
                К списку заявок
              </Button>
            </Link>
            <Button
              variant="outline"
              type="button"
              onClick={() =>
                queryClient.invalidateQueries({ queryKey: ["cabinet", "order", orderId] })
              }
            >
              Повторить
            </Button>
          </div>
        }
      />
    );
  }

  const order = orderQuery.data;
  // Разбивка из контракта: итого = торты + доставка; остаток — при получении
  const cakesTotal = toNumber(order.totalPrice) - toNumber(order.deliveryPrice);
  const remainder = toNumber(order.totalPrice) - toNumber(order.prepaymentAmount);
  const items = order.items ?? [];
  const photos = order.photos ?? [];

  return (
    // На широком экране состав слева, суммы и действия закреплены справа
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_18rem] xl:items-start">
      <div className="grid gap-5">
        <nav aria-label="Хлебные крошки" className="text-sm text-muted">
          <Link href="/cabinet" className="hover:text-blush-700">
            Личный кабинет
          </Link>
          <span aria-hidden="true"> / </span>
          <span className="text-espresso">Заявка №{order.number}</span>
        </nav>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-serif text-h1">Заявка №{order.number}</h1>
            <p className="text-muted mt-2 text-sm">
              Создана {formatOrderDateTime(order.createdAt)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} />
            {order.cancelRequested ? (
              <Badge tone="gold">Запрос на отмену у продавца</Badge>
            ) : null}
          </div>
        </div>

        <Card className="grid gap-4">
          <CardTitle>Ход заявки</CardTitle>
          <StatusTimeline status={order.status} />
        </Card>

        <Card className="grid gap-4">
          <CardTitle>Получение и связь</CardTitle>
          {/* Пары «подпись — значение»: на мобильном столбцом, на десктопе в две колонки */}
          <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
            <div className="grid gap-0.5">
              <dt className="text-muted text-xs">Дата и время</dt>
              <dd className="text-espresso">
                {formatOrderDate(order.desiredDate)}
                {order.deliverySlot ? `, ${order.deliverySlot}` : ""}
              </dd>
            </div>
            <div className="grid gap-0.5">
              <dt className="text-muted text-xs">Способ получения</dt>
              <dd className="text-espresso">
                {deliveryMethodLabels[order.deliveryMethod ?? "PICKUP"]}
              </dd>
            </div>
            {order.deliveryMethod === "DELIVERY" && order.address ? (
              <div className="grid gap-0.5 sm:col-span-2">
                <dt className="text-muted text-xs">Адрес</dt>
                <dd className="text-espresso">{order.address}</dd>
              </div>
            ) : null}
            {order.contactMethod ? (
              <div className="grid gap-0.5">
                <dt className="text-muted text-xs">Связь</dt>
                <dd className="text-espresso">
                  {contactMethodLabels[order.contactMethod]}
                  {order.phone ? `, ${order.phone}` : ""}
                </dd>
              </div>
            ) : null}
            {order.inscription ? (
              <div className="grid gap-0.5 sm:col-span-2">
                <dt className="text-muted text-xs">Надпись на торте</dt>
                <dd className="text-espresso">{order.inscription}</dd>
              </div>
            ) : null}
            {order.comment ? (
              <div className="grid gap-0.5 sm:col-span-2">
                <dt className="text-muted text-xs">Комментарий</dt>
                <dd className="text-espresso">{order.comment}</dd>
              </div>
            ) : null}
          </dl>
        </Card>

        <Card className="grid gap-4">
          <CardTitle>Состав заявки</CardTitle>
          {items.length === 0 ? (
            <p className="text-sm text-muted">Состав заявки недоступен.</p>
          ) : (
            <ul className="divide-cream-200 divide-y">
              {items.map((item, index) => (
                <li
                  key={`${item.productId ?? item.productTitle ?? index}`}
                  className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-espresso font-medium">
                      {item.productTitle ?? "Торт"}
                    </p>
                    <p className="text-muted text-xs">
                      {item.weightKg} кг
                      {item.pricePerKg
                        ? ` · ${formatPricePerKg(item.pricePerKg)}`
                        : ""}
                    </p>
                  </div>
                  <p className="text-espresso font-medium tabular-nums">
                    {formatMoney(item.lineTotal)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Фото готового торта</CardTitle>
            {photos.length > 0 ? (
              <span className="text-muted text-xs">фото: {photos.length}</span>
            ) : null}
          </div>
          {photos.length > 0 ? (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {photos.map((photo, index) => (
                <li key={`${photo.url}-${index}`}>
                  <ImageWithFallback
                    src={photo.url}
                    alt={`Фото торта по заявке №${order.number}`}
                    width={480}
                    height={360}
                    sizes="(min-width: 640px) 30vw, 45vw"
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">
              Продавец прикрепит фото после готовности — оно появится здесь и в
              списке заявок.
            </p>
          )}
        </Card>

        <Card className="grid gap-4">
          <CardTitle>Отзыв о заявке</CardTitle>
          {order.review ? (
            <ReviewView review={order.review} />
          ) : order.status === "DONE" ? (
            <>
              <p className="text-sm text-muted">
                Заявка выполнена — расскажите, как всё прошло: вкус,
                оформление, доставка. Отзыв увидит продавец, а после одобрения
                он появится на странице торта.
              </p>
              <ReviewForm
                orderId={order.id}
                onSubmitted={() =>
                  queryClient.invalidateQueries({
                    queryKey: ["cabinet", "order", orderId],
                  })
                }
              />
            </>
          ) : (
            <p className="text-sm text-muted">
              Отзыв можно оставить после выполнения заявки.
            </p>
          )}
        </Card>
      </div>

      {/* Суммы и действия закреплены у правого края на широком экране */}
      <aside className="grid gap-4 xl:sticky xl:top-6">
        <Card className="grid gap-3">
          <CardTitle>Суммы</CardTitle>
          <dl className="grid gap-2 text-sm">
            <div className="flex justify-between gap-6">
              <dt className="text-muted">Торты:</dt>
              <dd className="text-espresso">{formatMoney(cakesTotal)}</dd>
            </div>
            <div className="flex justify-between gap-6">
              <dt className="text-muted">Доставка:</dt>
              <dd className="text-espresso">{formatMoney(order.deliveryPrice)}</dd>
            </div>
            <div className="flex justify-between gap-6 border-t border-line-subtle pt-2">
              <dt className="font-medium text-espresso">Итого:</dt>
              <dd className="font-serif text-lg font-semibold text-espresso tabular-nums">
                {formatMoney(order.totalPrice)}
              </dd>
            </div>
            <div className="flex justify-between gap-6">
              <dt className="text-muted">Предоплата:</dt>
              <dd className="text-espresso">{formatMoney(order.prepaymentAmount)}</dd>
            </div>
            <div className="flex justify-between gap-6">
              <dt className="text-muted">Остаток при получении:</dt>
              <dd className="text-espresso">{formatMoney(remainder)}</dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-2 border-t border-line-subtle pt-3">
            <CancelOrderButton order={order} />
            <RepeatOrderButton orderId={order.id} orderNumber={order.number} />
          </div>
        </Card>
      </aside>
    </div>
  );
}

/** Оставленный отзыв: оценка, текст и статус модерации */
function ReviewView({ review }: { review: CustomerReview }) {
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <RatingStarsDisplay rating={review.rating} />
        <span className="text-sm text-muted">
          {reviewStatusLabels[review.status]}
        </span>
      </div>
      <p className="text-sm text-espresso">{review.text}</p>
    </div>
  );
}
