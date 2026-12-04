"use client";

import Link from "next/link";
import { ImageOff } from "lucide-react";
import type { MyOrderItem } from "@/lib/api/types";
import { formatMoney } from "@/lib/utils/money";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { CancelOrderButton } from "./CancelOrderButton";
import { formatOrderDate, formatOrderDateTime } from "./dates";
import { deliveryMethodLabels } from "./labels";
import { RepeatOrderButton } from "./RepeatOrderButton";
import { StatusTimeline } from "./StatusTimeline";
import { useOrderPhotos } from "./useOrderPhotos";

/** Фото продавец прикрепляет к готовой заявке — превью показываем только там */
const PHOTO_STATUSES = ["READY", "DONE"];

/** Заявка в списке кабинета: таймлайн статуса, фото торта, суммы и действия */
export function MyOrderCard({ order }: { order: MyOrderItem }) {
  const photoQuery = useOrderPhotos(
    order.id,
    PHOTO_STATUSES.includes(order.status),
  );
  const photos = photoQuery.data?.photos ?? [];

  return (
    <Card className="grid gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-h3">Заявка №{order.number}</h2>
          <p className="text-muted mt-1 text-sm">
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

      <StatusTimeline status={order.status} />

      {/* Превью фото: список заявок не отдаёт медиа, поэтому берём деталь заявки */}
      {photoQuery.isLoading ? (
        <div className="flex gap-2">
          <Skeleton className="h-20 w-20" />
          <Skeleton className="h-20 w-20" />
          <Skeleton className="h-20 w-20" />
        </div>
      ) : photos.length > 0 ? (
        <div className="grid gap-2">
          <p className="text-muted text-xs font-medium">
            Фото готового торта — {photos.length}
          </p>
          <ul className="flex flex-wrap gap-2">
            {(photos.length > 4 ? photos.slice(0, 4) : photos).map(
              (photo, index) => (
                <li key={`${photo.url}-${index}`}>
                  <ImageWithFallback
                    src={photo.url}
                    alt={`Фото торта по заявке №${order.number}`}
                    width={96}
                    height={96}
                    className="rounded-control h-20 w-20 object-cover"
                  />
                </li>
              ),
            )}
            {photos.length > 4 ? (
              <li className="text-muted flex h-20 w-20 items-center justify-center rounded-control border border-dashed border-line text-xs">
                +{photos.length - 4}
              </li>
            ) : null}
          </ul>
        </div>
      ) : null}

      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
          <dt className="text-muted">Дата получения:</dt>
          <dd className="text-espresso">
            {formatOrderDate(order.desiredDate)}
            {order.deliverySlot ? `, ${order.deliverySlot}` : ""}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
          <dt className="text-muted">Способ получения:</dt>
          <dd className="text-espresso">
            {order.deliveryMethod ? deliveryMethodLabels[order.deliveryMethod] : "—"}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
          <dt className="text-muted">Итого:</dt>
          <dd className="text-espresso font-medium">{formatMoney(order.totalPrice)}</dd>
        </div>
        <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
          <dt className="text-muted">Предоплата:</dt>
          <dd className="text-espresso">{formatMoney(order.prepaymentAmount)}</dd>
        </div>
      </dl>

      {/* Пустое превью не показываем — продавец мог ещё не сфотографировать торт */}
      {PHOTO_STATUSES.includes(order.status) &&
      !photoQuery.isLoading &&
      photos.length ===  0 ? (
        <p className="text-muted flex items-center gap-1.5 text-xs">
          <ImageOff className="h-3.5 w-3.5" aria-hidden="true" />
          Фото готового торта продавец прикрепит после выдачи
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Link href={`/cabinet/orders/${order.id}`}>
          <Button variant="secondary" size="sm" type="button">
            Подробно
          </Button>
        </Link>
        <CancelOrderButton order={order} />
        <RepeatOrderButton orderId={order.id} orderNumber={order.number} />
      </div>
    </Card>
  );
}