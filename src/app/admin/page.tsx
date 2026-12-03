"use client";

import { useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs, type TabItem } from "@/components/ui/Tabs";
import { OrderDetailsDrawer } from "@/components/admin/OrderDetailsDrawer";
import { OrdersTable } from "@/components/admin/OrdersTable";
import { RevenueChart } from "@/components/admin/RevenueChart";
import { StatsCards } from "@/components/admin/StatsCards";
import { ORDERS_LIMIT, useAdminOrders } from "@/components/admin/queries";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
} from "@/components/admin/statusMeta";
import type { AdminOrderItem, OrderStatus } from "@/lib/api/types";

const PAGE_SIZE = 10;
/** Дашборд заказов кабинета продавца (F8) */
export default function AdminDashboardPage() {
  const { data, isLoading, isError } = useAdminOrders();
  const [status, setStatus] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AdminOrderItem | null>(null);

  const orders = useMemo(() => data?.items ?? [], [data]);
  // Контракт отдаёт total — по нему видно, всё ли загружено одной страницей
  const total = data?.total ?? orders.length;
  const truncated = total > orders.length;

  const counts = useMemo(() => {
    const result = Object.fromEntries(
      ORDER_STATUSES.map((item) => [item, 0]),
    ) as Record<OrderStatus, number>;
    for (const order of orders) result[order.status] += 1;
    return result;
  }, [orders]);

  // Выручка месяца: выполненные заявки по дате создания (контракт не отдаёт
  // дату выполнения), поэтому подпись карточки называет именно её
  const revenue = useMemo(() => {
    const now = new Date();
    return orders
      .filter(
        (order) =>
          order.status === "DONE" &&
          new Date(order.createdAt).getMonth() === now.getMonth() &&
          new Date(order.createdAt).getFullYear() === now.getFullYear(),
      )
      .reduce((sum, order) => sum + Number(order.totalPrice), 0);
  }, [orders]);

  const tabs: TabItem[] = [
    { value: "ALL", label: "Все", count: orders.length },
    ...ORDER_STATUSES.map((item) => ({
      value: item,
      label: ORDER_STATUS_LABELS[item],
      count: counts[item],
    })),
  ];

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (status !== "ALL" && order.status !== status) return false;
      if (!query) return true;
      return (
        String(order.number).includes(query) ||
        order.customerName.toLowerCase().includes(query)
      );
    });
  }, [orders, status, search]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice(
    (current - 1) * PAGE_SIZE,
    current * PAGE_SIZE,
  );

  if (isLoading) {
    return (
      <div className="grid gap-4">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <EmptyState
        title="Не удалось загрузить заявки"
        description="Обновите страницу или попробуйте позже."
      />
    );
  }

  return (
    <div className="grid gap-5">
      <StatsCards counts={counts} revenue={revenue} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="border-cream-200 rounded-card border bg-surface p-4">
          <RevenueChart orders={orders} />
        </div>

        <div className="grid gap-3">
          <Tabs
            items={tabs}
            value={status}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          />
          <Input
            type="search"
            aria-label="Поиск по номеру или имени"
            placeholder="Поиск по номеру или имени"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {truncated ? (
        <p
          role="status"
          className="border-gold-300 bg-gold-200/40 text-gold-700 flex items-start gap-2 rounded-control border px-4 py-3 text-xs"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Показаны {orders.length} заявок из {total}: список загружен одной
          страницей (лимит {ORDERS_LIMIT}). Более старые заявки в фильтрах,
          поиске и выручке не участвуют — уточните запрос или отфильтруйте по
          статусу.
        </p>
      ) : null}

      {visible.length === 0 ? (
        <EmptyState
          title="Заявок не найдено"
          description="Измените фильтр или поисковый запрос."
        />
      ) : (
        <OrdersTable orders={visible} onOpen={setSelected} />
      )}

      <Pagination
        page={current}
        total={filtered.length}
        limit={PAGE_SIZE}
        onPageChange={setPage}
      />

      <OrderDetailsDrawer order={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
