"use client";

import { useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs, type TabItem } from "@/components/ui/Tabs";
import { OrderDetailsDrawer } from "@/components/admin/OrderDetailsDrawer";
import { OrdersTable } from "@/components/admin/OrdersTable";
import { RevenueChart } from "@/components/admin/RevenueChart";
import { StatsCards } from "@/components/admin/StatsCards";
import {
  ORDERS_PAGE_SIZE,
  SEARCH_SCAN_LIMIT,
  useAdminOrders,
  useAdminOrdersSummary,
  useAdminStatusCounts,
} from "@/components/admin/queries";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
} from "@/components/admin/statusMeta";
import type { AdminOrderItem, OrderStatus } from "@/lib/api/types";

/** Дашборд заказов кабинета продавца (F8) */
export default function AdminDashboardPage() {
  const [tab, setTab] = useState<OrderStatus | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AdminOrderItem | null>(null);

  const query = search.trim().toLowerCase();
  const searching = query.length >  0;
  const statusFilter = tab === "ALL" ? undefined : tab;

  // Список: страница контракта; при поиске — окно побольше без серверных страниц
  const ordersQuery = useAdminOrders(
    searching ? { status: statusFilter } : { status: statusFilter, page },
  );
  // Сводка для KPI и графика: агрегатов по заявкам контракт не отдаёт
  const summaryQuery = useAdminOrdersSummary();

  const items = useMemo(() => ordersQuery.data?.items ?? [], [ordersQuery.data]);
  const total = ordersQuery.data?.total ?? items.length;

  const summaryItems = useMemo(
    () => summaryQuery.data?.items ?? [],
    [summaryQuery.data],
  );
  const summaryTotal = summaryQuery.data?.total ?? summaryItems.length;
  // Сводка неполная, если заявок больше предельной страницы — тогда счётчики
  // и выручка считаются по её границе, и UI честно об этом предупреждает
  const summaryTruncated = summaryTotal > summaryItems.length;

  const localCounts = useMemo(() => {
    const result: Record<OrderStatus, number> = {
      NEW:  0,
      CONFIRMED:  0,
      IN_PROGRESS:  0,
      READY:  0,
      DONE:  0,
      CANCELLED:  0,
    };
    for (const order of summaryItems) result[order.status] +=  1;
    return result;
  }, [summaryItems]);

  // Точные total по статусам запрашиваем только когда сводка неполная
  const countsQuery = useAdminStatusCounts(summaryTruncated);
  const counts: Record<OrderStatus, number> = {
    NEW:  0,
    CONFIRMED:  0,
    IN_PROGRESS:  0,
    READY:  0,
    DONE:  0,
    CANCELLED:  0,
  };
  ORDER_STATUSES.forEach((status, index) => {
    counts[status] = summaryTruncated
      ? (countsQuery[index]?.data ??  0)
      : localCounts[status];
  });

  // Выручка месяца: выполненные заявки по дате создания (контракт не отдаёт
  // дату выполнения), поэтому подпись карточки называет именно её
  const revenue = useMemo(() => {
    const now = new Date();
    return summaryItems
      .filter(
        (order) =>
          order.status === "DONE" &&
          new Date(order.createdAt).getMonth() === now.getMonth() &&
          new Date(order.createdAt).getFullYear() === now.getFullYear(),
      )
      .reduce((sum, order) => sum + Number(order.totalPrice),  0);
  }, [summaryItems]);

  const tabs: TabItem[] = [
    { value: "ALL", label: "Все", count: total },
    ...ORDER_STATUSES.map((item) => ({
      value: item,
      label: ORDER_STATUS_LABELS[item],
      count: counts[item],
    })),
  ];

  // Поиск контракт не поддерживает — фильтруем загруженное окно на клиенте
  const filtered = useMemo(() => {
    if (!searching) return items;
    return items.filter(
      (order) =>
        String(order.number).includes(query) ||
        order.customerName.toLowerCase().includes(query),
    );
  }, [items, query, searching]);

  const pages = searching
    ? Math.max(1, Math.ceil(filtered.length / ORDERS_PAGE_SIZE))
    : Math.max(1, Math.ceil(total / ORDERS_PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = searching
    ? filtered.slice(
        (current -  1) * ORDERS_PAGE_SIZE,
        current * ORDERS_PAGE_SIZE,
      )
    : items;

  if (ordersQuery.isPending && !ordersQuery.data) {
    return <DashboardSkeleton />;
  }

  if (ordersQuery.isError && !ordersQuery.data) {
    return (
      <EmptyState
        title="Не удалось загрузить заявки"
        description="Проверьте соединение и попробуйте снова."
        action={
          <Button variant="outline" type="button" onClick={() => void ordersQuery.refetch()}>
            Повторить
          </Button>
        }
      />
    );
  }

  return (
    <div className="grid gap-5">
      <StatsCards counts={counts} revenue={revenue} />

      {/* Сводка считается по предельной странице — при переполнении предупреждаем */}
      {summaryTruncated ? (
        <p
          role="status"
          className="border-gold-300 bg-gold-200/40 text-gold-700 flex items-start gap-2 rounded-control border px-4 py-3 text-xs"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Сводка, выручка и график считаются по загруженным заявкам:{" "}
          {summaryItems.length} из {summaryTotal}. Сам список ниже фильтруется
          и листается на сервере — в нём видны все заявки.
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="border-line-subtle rounded-card border bg-surface p-4">
          <RevenueChart orders={summaryItems} />
        </div>

        {/* Фильтры и поиск — справа от графика, всей шириной на мобильном */}
        <div className="grid content-start gap-3">
          <Tabs
            items={tabs}
            value={tab}
            onChange={(value) => {
              setTab(value as OrderStatus | "ALL");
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

      {/* Поиск охватывает только загруженное окно — при переполнении честно пишем */}
      {searching && total > SEARCH_SCAN_LIMIT ? (
        <p className="text-muted text-xs">
          Поиск идёт по {SEARCH_SCAN_LIMIT} последним заявкам этого фильтра —
          контракт не отдаёт поиск по всем заявкам.
        </p>
      ) : null}

      {visible.length ===  0 ? (
        <EmptyState
          title={searching ? "Заявок не найдено" : "Заявок пока нет"}
          description={
            searching
              ? "Измените поисковый запрос или снимите фильтр статуса."
              : "Новые заявки из витрины появятся здесь автоматически."
          }
        />
      ) : (
        <OrdersTable orders={visible} onOpen={setSelected} />
      )}

      <Pagination
        page={current}
        total={searching ? filtered.length : total}
        limit={ORDERS_PAGE_SIZE}
        onPageChange={setPage}
      />

      <OrderDetailsDrawer order={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

/** Скелетон дашборда: KPI, график и таблица — чтобы вёрстка не прыгала */
function DashboardSkeleton() {
  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        <Skeleton className="col-span-2 h-24 w-full" />
        {ORDER_STATUSES.map((status) => (
          <Skeleton key={status} className="h-24 w-full" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Skeleton className="h-64 w-full" />
        <div className="grid gap-3">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-10 w-full max-w-sm" />
        </div>
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
