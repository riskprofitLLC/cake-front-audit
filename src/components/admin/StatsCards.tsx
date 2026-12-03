"use client";

import { TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { formatMoney } from "@/lib/utils/money";
import { ORDER_STATUS_LABELS, ORDER_STATUSES } from "./statusMeta";
import type { OrderStatus } from "@/lib/api/types";

const monthFormat = new Intl.DateTimeFormat("ru-RU", {
  month: "long",
  year: "numeric",
});

/** Карточки-счётчики по статусам и выручка выполненных заявок месяца */
export function StatsCards({
  counts,
  revenue,
}: {
  counts: Record<OrderStatus, number>;
  revenue: number;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
      <Card className="bg-gold-100 border-line-strong col-span-2 grid gap-1 p-4">
        <p className="text-gold-700 flex items-center gap-1.5 text-xs font-medium">
          <TrendingUp className="h-4 w-4" aria-hidden="true" />
          Выручка месяца
        </p>
        <p className="font-serif text-2xl font-semibold tabular-nums">
          {formatMoney(revenue)}
        </p>
        {/* Честная подпись: считаем по дате создания заявки, не по дате выполнения */}
        <p className="text-gold-700 text-xs">
          выполненные заявки, созданные в {monthFormat.format(new Date())}
        </p>
      </Card>
      {ORDER_STATUSES.map((status) => (
        <Card key={status} className="grid gap-1 p-4">
          <p className="text-muted text-xs">{ORDER_STATUS_LABELS[status]}</p>
          <p className="font-serif text-2xl font-semibold tabular-nums">
            {counts[status]}
          </p>
        </Card>
      ))}
    </div>
  );
}
