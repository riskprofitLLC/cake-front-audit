"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getApiErrorMessage } from "@/lib/api/client";
import type { MyOrderItem, OrderStatus } from "@/lib/api/types";
import { cabinetPost, type CabinetHttpError } from "@/lib/api/http";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";

/** Из NEW/CONFIRMED отмена сразу; из IN_PROGRESS/READY — запрос продавцу (контракт) */
export type CancelMode = "immediate" | "request" | "none";

export function cancelModeOf(status: OrderStatus): CancelMode {
  if (status === "NEW" || status === "CONFIRMED") return "immediate";
  if (status === "IN_PROGRESS" || status === "READY") return "request";
  return "none";
}

export function CancelOrderButton({
  order,
}: {
  order: MyOrderItem;
}) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const mode = cancelModeOf(order.status);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      // 200 — отмена сразу, 202 — запрос ушёл продавцу на согласование
      const response = await cabinetPost<MyOrderItem>(`/orders/my/${order.id}/cancel`);
      return response.status;
    },
    onSuccess: (status) => {
      setConfirmOpen(false);
      setError(null);
      queryClient.invalidateQueries({ queryKey: ["cabinet"] });
      if (status === 202) {
        toast.show("Запрос на отмену отправлен продавцу", "info");
      } else {
        toast.show(`Заявка №${order.number} отменена`, "success");
      }
    },
    onError: (mutationError) => {
      // Закрываем диалог и показываем причину под кнопкой — ConfirmDialog не рендерит children
      setConfirmOpen(false);
      // cabinetPost бросает собственный Error с полем response, не AxiosError
      const status = (mutationError as CabinetHttpError).response?.status;
      setError(
        status === 409
          ? "Эту заявку уже нельзя отменить — статус изменился"
          : getApiErrorMessage(mutationError),
      );
    },
  });

  if (mode === "none") return null;

  return (
    <>
      <div>
        <Button
          variant="outline"
          size="sm"
          type="button"
          onClick={() => {
            setError(null);
            setConfirmOpen(true);
          }}
        >
          {mode === "immediate" ? "Отменить заявку" : "Запросить отмену"}
        </Button>
        {mode === "request" ? (
          <p className="mt-1 text-xs text-muted">
            Торт уже в работе — отмену согласует продавец
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="mt-1 text-xs text-red-600">
            {error}
          </p>
        ) : null}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={
          mode === "immediate"
            ? `Отменить заявку №${order.number}?`
            : `Запросить отмену заявки №${order.number}?`
        }
        description={
          mode === "immediate"
            ? "Заявка будет отменена сразу. Если передумаете — оформите новую."
            : "Продавец получит запрос на отмену и свяжется с вами. Заявка останется в текущем статусе до решения продавца."
        }
        confirmLabel={mode === "immediate" ? "Отменить заявку" : "Отправить запрос"}
        loading={mutation.isPending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => mutation.mutate()}
      />
    </>
  );
}