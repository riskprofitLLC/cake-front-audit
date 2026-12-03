"use client";

import Link from "next/link";
import type { MyOrderItem } from "@/lib/api/types";
import { formatMoney } from "@/lib/utils/money";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { CancelOrderButton } from "./CancelOrderButton";
import { formatOrderDate, formatOrderDateTime } from "./dates";
import { deliveryMethodLabels } from "./labels";
import { RepeatOrderButton } from "./RepeatOrderButton";
import { StatusTimeline } from "./StatusTimeline";

/** Заявка в списке кабинета: таймлайн статуса, суммы и быстрые действия */
export function MyOrderCard({ order }: { order: MyOrderItem }) {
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
