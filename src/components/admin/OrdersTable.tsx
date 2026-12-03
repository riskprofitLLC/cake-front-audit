"use client";

import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatMoney } from "@/lib/utils/money";
import { StatusSelect } from "./StatusSelect";
import { CONTACT_METHOD_LABELS, DELIVERY_METHOD_LABELS } from "./statusMeta";
import type { AdminOrderItem } from "@/lib/api/types";

const dateFormat = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "2-digit",
  year: "2-digit",
});

const dateTimeFormat = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

/** Подпись поля строки на мобильном: на десктопе колонки подписаны шапкой */
function RowLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-muted mr-2 text-xs font-medium md:hidden">
      {children}
    </span>
  );
}

const rowClass =
  "border-line-subtle block border bg-surface p-4 not-last:mb-3 md:table-row md:p-0";

const cellClass = "block py-1 md:table-cell md:px-3 md:py-3";

/** Заявки кабинета продавца: карточки на мобильном, компактная таблица на десктопе (F8) */
export function OrdersTable({
  orders,
  onOpen,
}: {
  orders: AdminOrderItem[];
  onOpen: (order: AdminOrderItem) => void;
}) {  return (
    <div className="md:border-line-subtle md:overflow-x-auto md:rounded-card md:border md:bg-surface">
      <table className="w-full text-sm">
        <thead className="text-muted max-md:hidden md:table-header-group md:border-b md:text-left md:text-xs">
          <tr className="md:table-row">
            <th scope="col" className="px-3 py-3 font-medium">Заявка</th>
            <th scope="col" className="px-3 py-3 font-medium">Клиент</th>
            <th scope="col" className="px-3 py-3 font-medium">Когда</th>
            <th scope="col" className="px-3 py-3 font-medium">Получение</th>
            <th scope="col" className="px-3 py-3 font-medium">Надпись</th>
            <th scope="col" className="px-3 py-3 font-medium">Сумма</th>
            <th scope="col" className="px-3 py-3 font-medium">Статус</th>
            <th scope="col" className="px-3 py-3 font-medium">
              <span className="sr-only">Действия</span>
            </th>
          </tr>
        </thead>
        <tbody className="md:table-row-group">
          {orders.map((order) => (
            <tr key={order.id} className={rowClass}>
              <td className={cellClass}>
                <div className="flex flex-wrap items-center gap-2">
                  <RowLabel>Заявка</RowLabel>
                  <span className="font-medium">№{order.number}</span>
                  <StatusBadge status={order.status} />
                </div>
              </td>

              <td className={cellClass}>
                <RowLabel>Клиент</RowLabel>
                <span className="block">{order.customerName}</span>
                <a
                  href={`tel:${order.phone.replace(/\s/g, "")}`}
                  className="text-blush-700 block underline"
                >
                  {order.phone}
                </a>
                <span className="text-muted block text-xs">
                  {CONTACT_METHOD_LABELS[order.contactMethod]}
                </span>
              </td>

              <td className={cellClass}>
                <RowLabel>Когда</RowLabel>
                <span className="block whitespace-nowrap">
                  {dateFormat.format(new Date(`${order.desiredDate}T00:00:00`))}
                </span>
                <span className="text-muted block text-xs">
                  {order.deliverySlot}
                </span>
              </td>

              <td className={cellClass}>
                <RowLabel>Получение</RowLabel>
                <span className="block">
                  {DELIVERY_METHOD_LABELS[order.deliveryMethod]}
                </span>
                {order.deliveryMethod === "DELIVERY" && order.address ? (
                  <span className="text-muted block max-w-[220px] text-xs">
                    {order.address}
                  </span>
                ) : null}
              </td>

              <td className={cellClass}>
                <RowLabel>Надпись</RowLabel>
                {order.inscription ? (
                  <span className="block max-w-[180px]">{order.inscription}</span>
                ) : (
                  <span className="text-muted">—</span>
                )}
              </td>

              <td className={cellClass}>
                <RowLabel>Сумма</RowLabel>
                <span className="block font-medium whitespace-nowrap">
                  {formatMoney(order.totalPrice)}
                </span>
                <span className="text-muted block text-xs">
                  создана {dateTimeFormat.format(new Date(order.createdAt))}
                </span>
              </td>

              <td className={cellClass}>
                <div className="flex flex-col items-start gap-1.5">
                  <StatusSelect orderId={order.id} status={order.status} />
                </div>
              </td>

              <td className={cellClass}>
                <Button
                  variant="ghost"
                  size="sm"
                  type="button"
                  onClick={() => onOpen(order)}
                >
                  Детали
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
