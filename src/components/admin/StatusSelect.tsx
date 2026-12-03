"use client";

import { Select, type SelectOption } from "@/components/ui/Select";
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

  const options: SelectOption[] = [
    { value: status, label: ORDER_STATUS_LABELS[status] },
    ...STATUS_TRANSITIONS[status].map((next) => ({
      value: next,
      label: ORDER_STATUS_LABELS[next],
    })),
  ];

  return (
    <Select
      aria-label="Статус заявки"
      options={options}
      value={status}
      disabled={mutation.isPending}
      onChange={(event) => {
        const next = event.target.value as OrderStatus;
        if (next === status) return;
        mutation.mutate(
          { id: orderId, status: next },
          {
            onSuccess: () =>
              toast.show(`Статус: ${ORDER_STATUS_LABELS[next]}`, "success"),
            onError: () => toast.show("Не удалось сменить статус", "error"),
          },
        );
      }}
    />
  );
}
