"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatMoney, toNumber } from "@/lib/utils/money";
import { useToast } from "@/components/ui/Toast";
import { Drawer } from "@/components/ui/Drawer";
import { useAttachOrderPhoto } from "./queries";
import { StatusSelect } from "./StatusSelect";
import { CONTACT_METHOD_LABELS, DELIVERY_METHOD_LABELS } from "./statusMeta";
import type { AdminOrderItem } from "@/lib/api/types";

const dateTimeFormat = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

/** Детали заявки: состав, разбивка сумм и прикрепление фото (F8) */
export function OrderDetailsDrawer({
  order,
  onClose,
}: {
  order: AdminOrderItem | null;
  onClose: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const attach = useAttachOrderPhoto();
  const toast = useToast();

  if (!order) return null;

  const cakesTotal = toNumber(order.totalPrice) - toNumber(order.deliveryPrice);

  async function onFile(file: File | undefined) {
    if (!file || !order) return;
    setError(null);
    try {
      // POST /admin/orders/:id/photos сам принимает файл — отдельная
      // загрузка в /admin/uploads давала лишь сироту в хранилище
      await attach.mutateAsync({ orderId: order.id, file });
      toast.show("Фото прикреплено к заявке", "success");
    } catch {
      setError("Не удалось прикрепить фото. Попробуйте ещё раз.");
    }
  }
  return (
    <Drawer
      open={Boolean(order)}
      onClose={onClose}
      busy={attach.isPending}
      title={`Заявка №${order.number}`}
      description={`создана ${dateTimeFormat.format(new Date(order.createdAt))}`}
    >
      <div className="grid gap-5">
        <div className="grid gap-1.5 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} />
          </div>
          {/* Статус меняется и из таблицы, и из деталей — по одной таблице переходов */}
          <div className="max-w-56">
            <StatusSelect orderId={order.id} status={order.status} />
          </div>
          <p>
            <span className="text-muted">Клиент: </span>
            {order.customerName}
          </p>
          <p>
            <span className="text-muted">Телефон: </span>
            <a
              href={`tel:${order.phone.replace(/\s/g, "")}`}
              className="text-blush-700 underline"
            >
              {order.phone}
            </a>
          </p>
          <p>
            <span className="text-muted">Связь: </span>
            {CONTACT_METHOD_LABELS[order.contactMethod]}
          </p>
          <p>
            <span className="text-muted">Получение: </span>
            {DELIVERY_METHOD_LABELS[order.deliveryMethod]}
            {order.deliveryMethod === "DELIVERY" && order.address
              ? `, ${order.address}`
              : ""}
          </p>
          <p>
            <span className="text-muted">Дата и интервал: </span>
            {order.desiredDate}, {order.deliverySlot}
          </p>
          {order.inscription ? (
            <p>
              <span className="text-muted">Надпись на торте: </span>
              {order.inscription}
            </p>
          ) : null}
          {order.comment ? (
            <p>
              <span className="text-muted">Комментарий: </span>
              {order.comment}
            </p>
          ) : null}
        </div>

        <h3 className="font-serif text-h3 font-semibold text-espresso">Состав</h3>
        <table className="mt-2 w-full text-sm">
          <thead className="text-muted text-left text-xs">
            <tr>
              <th className="py-1.5 font-medium">Торт</th>
              <th className="py-1.5 font-medium">Вес</th>
              <th className="py-1.5 font-medium">Цена/кг</th>
              <th className="py-1.5 text-right font-medium">Сумма</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item, index) => (
              <tr
                key={`${item.productTitle}-${index}`}
                className="border-line-subtle border-t"
              >
                <td className="py-1.5">{item.productTitle ?? "Торт"}</td>
                <td className="py-1.5">{item.weightKg} кг</td>
                <td className="py-1.5">{formatMoney(item.pricePerKg)}</td>
                <td className="py-1.5 text-right">
                  {formatMoney(item.lineTotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="mt-4 grid gap-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Торты</dt>
            <dd>{formatMoney(cakesTotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Доставка</dt>
            <dd>{formatMoney(order.deliveryPrice)}</dd>
          </div>
          <div className="flex justify-between font-semibold">
            <dt>Итого</dt>
            <dd>{formatMoney(order.totalPrice)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Предоплата</dt>
            <dd>{formatMoney(order.prepaymentAmount)}</dd>
          </div>
        </dl>

        <h3 className="font-serif text-h3 font-semibold text-espresso">Фото заявки</h3>
        <p className="text-muted mt-1 text-xs">
          Покупатель увидит прикреплённые фото в своём кабинете.
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              void onFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          <Button
            variant="secondary"
            size="sm"
            type="button"
            loading={attach.isPending}
            onClick={() => fileRef.current?.click()}
          >
            Прикрепить фото
          </Button>
        </div>
        {error ? (
          <p role="alert" className="mt-2 text-sm text-danger">
            {error}
          </p>
        ) : null}
      </div>
    </Drawer>
  );
}
