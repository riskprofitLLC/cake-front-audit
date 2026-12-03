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
        <Skeleton className="h-64 w-full" />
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

  return (
    <div className="grid gap-6">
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
          <p className="text-muted mt2 text-sm">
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
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
            <dt className="text-muted">Дата и время:</dt>
            <dd className="text-espresso">
              {formatOrderDate(order.desiredDate)}
              {order.deliverySlot ? `, ${order.deliverySlot}` : ""}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
            <dt className="text-muted">Способ:</dt>
            <dd className="text-espresso">
              {deliveryMethodLabels[order.deliveryMethod ?? "PICKUP"]}
            </dd>
          </div>
          {order.deliveryMethod === "DELIVERY" && order.address ? (
            <div className="flex flex-col gap-0.5 sm:col-span-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
              <dt className="text-muted">Адрес:</dt>
              <dd className="text-espresso">{order.address}</dd>
            </div>
          ) : null}
          {order.contactMethod ? (
            <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
              <dt className="text-muted">Связь:</dt>
              <dd className="text-espresso">
                {contactMethodLabels[order.contactMethod]}
                {order.phone ? `, ${order.phone}` : ""}
              </dd>
            </div>
          ) : null}
          {order.inscription ? (
            <div className="flex flex-col gap-0.5 sm:col-span-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
              <dt className="text-muted">Надпись на торте:</dt>
              <dd className="text-espresso">{order.inscription}</dd>
            </div>
          ) : null}
          {order.comment ? (
            <div className="flex flex-col gap-0.5 sm:col-span-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
              <dt className="text-muted">Комментарий:</dt>
              <dd className="text-espresso">{order.comment}</dd>
            </div>
          ) : null}
        </dl>
      </Card>

      <Card className="grid gap-4">
        <CardTitle>Состав и суммы</CardTitle>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th scope="col" className="pb-2 pr-3 font-medium">Торт</th>
                <th scope="col" className="pb-2 pr-3 font-medium">Вес</th>
                <th scope="col" className="pb-2 pr-3 font-medium">Цена за кг</th>
                <th scope="col" className="pb-2 font-medium">Сумма</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {(order.items ?? []).map((item, index) => (
                <tr key={`${item.productId ?? item.productTitle ?? index}`}>
                  <td className="py-2 pr-3 text-espresso">
                    {item.productTitle ?? "Торт"}
                  </td>
                  <td className="py-2 pr-3 text-espresso">{item.weightKg} кг</td>
                  <td className="py-2 pr-3 text-espresso">
                    {item.pricePerKg ? formatPricePerKg(item.pricePerKg) : "—"}
                  </td>
                  <td className="py-2 text-right font-medium text-espresso">
                    {formatMoney(item.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="grid gap-2 text-sm sm:justify-self-end sm:min-w-72">
          <div className="flex justify-between gap-6">
            <dt className="text-muted">Торты:</dt>
            <dd className="text-espresso">{formatMoney(cakesTotal)}</dd>
          </div>
          <div className="flex justify-between gap-6">
            <dt className="text-muted">Доставка:</dt>
            <dd className="text-espresso">{formatMoney(order.deliveryPrice)}</dd>
          </div>
          <div className="flex justify-between gap-6 border-t border-cream-200 pt-2">
            <dt className="font-medium text-espresso">Итого:</dt>
            <dd className="font-serif text-lg font-semibold text-espresso">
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
      </Card>

      <Card className="grid gap-4">
        <CardTitle>Фото готового торта</CardTitle>
        {(order.photos ?? []).length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {(order.photos ?? []).map((photo, index) => (
              <ImageWithFallback
                key={`${photo.url}-${index}`}
                src={photo.url}
                alt={`Фото торта по заявке №${order.number}`}
                width={480}
                height={360}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">
            Продавец ещё не прикрепил фото — оно появится здесь после готовности.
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
              Заявка выполнена — расскажите, как всё прошло: вкус, оформление,
              доставка. Отзыв увидит продавец, а после одобрения он появится на
              странице торта.
            </p>
            <ReviewForm
              orderId={order.id}
              onSubmitted={() =>
                queryClient.invalidateQueries({ queryKey: ["cabinet", "order", orderId] })
              }
            />
          </>
        ) : (
          <p className="text-sm text-muted">
            Отзыв можно оставить после выполнения заявки.
          </p>
        )}
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        <CancelOrderButton order={order} />
        <RepeatOrderButton orderId={order.id} orderNumber={order.number} />
      </div>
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
