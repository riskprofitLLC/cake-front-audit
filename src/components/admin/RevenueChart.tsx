"use client";

import { useId } from "react";
import type { AdminOrderItem } from "@/lib/api/types";
import { toNumber } from "@/lib/utils/money";

const DAYS = 14;

interface Bucket {
  /** ISO-дата дня (YYYY-MM-DD) */
  date: string;
  count: number;
  revenue: number;
}

/** Заявки и выручка по дням за последние две недели — для мини-графика дашборда */
export function buildDailyBuckets(orders: AdminOrderItem[], now = new Date()) {
  const buckets: Bucket[] = [];
  const index = new Map<string, Bucket>();
  for (let offset = DAYS - 1; offset >= 0; offset -= 1) {
    const day = new Date(now);
    day.setDate(day.getDate() - offset);
    const bucket: Bucket = {
      date: day.toISOString().slice(0, 10),
      count: 0,
      revenue: 0,
    };
    buckets.push(bucket);
    index.set(bucket.date, bucket);
  }
  for (const order of orders) {
    const bucket = index.get(order.createdAt.slice(0, 10));
    if (!bucket) continue;
    bucket.count += 1;
    if (order.status !== "CANCELLED") bucket.revenue += toNumber(order.totalPrice);
  }
  return buckets;
}

const dayFormat = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
});

/** Мини-график дашборда: столбцы заявок по дням на чистом SVG */
export function RevenueChart({ orders }: { orders: AdminOrderItem[] }) {
  const titleId = useId();
  const buckets = buildDailyBuckets(orders);
  const max = Math.max(1, ...buckets.map((bucket) => bucket.count));
  const totalCount = buckets.reduce((sum, bucket) => sum + bucket.count, 0);
  const totalRevenue = buckets.reduce((sum, bucket) => sum + bucket.revenue, 0);
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={titleId} className="font-serif text-h3">
          Заявки по дням
        </h2>
        <p className="text-muted text-xs">
          за 14 дней: {totalCount} заявок
        </p>
      </div>

      <svg
        viewBox="0 0 280 96"
        role="img"
        aria-labelledby={titleId}
        aria-label={`Столбчатая диаграмма: ${buckets
          .map((bucket) => `${dayFormat.format(new Date(bucket.date))} — ${bucket.count}`)
          .join(", ")}`}
        className="h-28 w-full"
        preserveAspectRatio="none"
      >
        {[0.25, 0.5, 0.75, 1].map((level) => (
          <line
            key={level}
            x1="0"
            x2="280"
            y1={96 - level * 88}
            y2={96 - level * 88}
            strokeWidth="1"
            className="stroke-cream-200"
          />
        ))}
        {buckets.map((bucket, position) => {
          const height = (bucket.count / max) * 84;
          const width = 280 / DAYS;
          return (
            <rect
              key={bucket.date}
              x={position * width + width * 0.18}
              y={92 - height}
              width={width * 0.64}
              height={Math.max(height, bucket.count > 0 ? 2 : 0)}
              rx="2"
              className={
                bucket.count > 0 ? "fill-gold-500" : "fill-cream-200"
              }
            />
          );
        })}
      </svg>

      <div className="text-muted flex justify-between text-[10px]">
        <span>{dayFormat.format(new Date(buckets[0].date))}</span>
        <span>{dayFormat.format(new Date(buckets[buckets.length - 1].date))}</span>
      </div>

      {/* Выручка считается по дате создания заявки: контракт не отдаёт дату выполнения */}
      <p className="text-muted text-xs">
        Выручка за эти дни (без отменённых, по дате создания):{" "}
        <span className="text-espresso font-medium tabular-nums">
          {totalRevenue.toLocaleString("ru-RU")} ₽
        </span>
      </p>
    </div>
  );
}
