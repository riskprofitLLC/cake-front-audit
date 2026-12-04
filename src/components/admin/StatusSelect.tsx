"use client";

import { useState } from "react";
import { Select, type SelectOption } from "@/components/ui/Select";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useUpdateOrderStatus } from "./queries";
import { ORDER_STATUS_LABELS, STATUS_TRANSITIONS } from "./statusMeta";
import type { OrderStatus } from "@/lib/api/types";
import { useToast } from "@/components/ui/Toast";

/** Смена статуса заявки строго по таблице переходов контракта */
export function StatusSelect({
  orderId,
  status,
}: {
  orderId: string;
  status: OrderStatus;
}) {
  const mutation = useUpdateOrderStatus();
  const toast = useToast();
  // Отмена — необратимое для покупателя решение: спрашиваем подтверждение
  const [pendingCancel, setPendingCancel] = useState(false);

  const options: SelectOption[] = [
    { value: status, label: ORDER_STATUS_LABELS[status] },
    ...STATUS_TRANSITIONS[status].map((next) => ({
      value: next,
      label: ORDER_STATUS_LABELS[next],
    })),
  ];

  function change(next: OrderStatus) {
    if (next === status) return;
    if (next === "CANCELLED") {
      setPendingCancel(true);
      return;
    }
    mutation.mutate(
      { id: orderId, status: next },
      {
        onSuccess: () =>
          toast.show(`Статус: ${ORDER_STATUS_LABELS[next]}`, "success"),
        onError: () => toast.show("Не удалось сменить статус", "error"),
      },
    );
  }

  return (
    <>
      <Select
        aria-label="Статус заявки"
        options={options}
        value={status}
        disabled={mutation.isPending}
        onChange={(event) => change(event.target.value as OrderStatus)}
      />
      <ConfirmDialog
        open={pendingCancel}
        title="Отменить заявку?"
        description="Покупатель увидит заявку отменённой в личном кабинете. Вернуть её можно будет переходом из «Отменена» в «Новая»."
        confirmLabel="Отменить заявку"
        loading={mutation.isPending}
        onCancel={() => setPendingCancel(false)}
        onConfirm={() =>
          mutation.mutate(
            { id: orderId, status: "CANCELLED" },
            {
              onSuccess: () => {
                setPendingCancel(false);
                toast.show("Статус: Отменена", "success");
              },
              onError: () => {
                setPendingCancel(false);
                toast.show("Не удалось сменить статус", "error");
              },
            },
          )
        }
      />
    </>
  );
}
