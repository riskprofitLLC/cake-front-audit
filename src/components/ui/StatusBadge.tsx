import type { OrderStatus } from "@/lib/api/types";
import { Badge } from "./Badge";

const statusMeta: Record<
  OrderStatus,
  { label: string; tone: "neutral" | "pink" | "gold" | "green" | "red" }
> = {
  NEW: { label: "Новая", tone: "gold" },
  CONFIRMED: { label: "Подтверждена", tone: "pink" },
  IN_PROGRESS: { label: "В работе", tone: "pink" },
  READY: { label: "Готова", tone: "green" },
  DONE: { label: "Выполнена", tone: "green" },
  CANCELLED: { label: "Отменена", tone: "red" },
};

/** Статус заявки из контракта */
export function StatusBadge({ status }: { status: OrderStatus }) {
  const meta = statusMeta[status];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}
