"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { ORDER_STATUS_LABELS } from "@/components/admin/statusMeta";
import type { OrderStatus } from "@/lib/api/types";

/** Путь заявки по статусам контракта; отмена — отдельная ветка */
const FLOW: OrderStatus[] = ["NEW", "CONFIRMED", "IN_PROGRESS", "READY", "DONE"];

const STEP_HINTS: Partial<Record<OrderStatus, string>> = {
  NEW: "Заявка принята, продавец свяжется с вами",
  CONFIRMED: "Условия и предоплата согласованы",
  IN_PROGRESS: "Торт в работе",
  READY: "Торт готов к выдаче",
  DONE: "Заявка выполнена",
};

/** Таймлайн статусов заявки: пройденные шаги, текущий и отмена */
export function StatusTimeline({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  if (status === "CANCELLED") {
    return (
      <div className={cn("grid gap-2", className)}>
        <p className="text-muted text-sm">Заявка отменена</p>
        <div
          className="bg-cream-200 relative h-1.5 rounded-full"
          role="img"
          aria-label="Заявка отменена"
        >
          <div className="bg-blush-500 absolute inset-y-0 left-0 w-full rounded-full" />
        </div>
      </div>
    );
  }

  const currentIndex = FLOW.indexOf(status);

  return (
    <div className={cn("grid gap-2", className)}>
      {/* Компактная линейка шагов: точки соединяет линия прогресса */}
      <ol className="flex items-center gap-1.5" aria-label="Ход заявки">
        {FLOW.map((step, index) => {
          const done = index < currentIndex;
          const current = index === currentIndex;
          return (
            <li
              key={step}
              className="flex flex-1 items-center gap-1.5"
              aria-label={`${ORDER_STATUS_LABELS[step]}${
                current ? " — текущий статус" : done ? " — пройден" : ""
              }`}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px]",
                  done && "border-gold-500 bg-gold-500 text-white",
                  current && "border-gold-500 bg-surface text-gold-700",
                  !done && !current && "border-line bg-surface text-muted",
                )}
              >
                {done ? <Check className="h-3 w-3" /> : index + 1}
              </span>
              {index < FLOW.length - 1 ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-0.5 flex-1 rounded-full",
                    done ? "bg-gold-500" : "bg-cream-200",
                  )}
                />
              ) : null}
            </li>
          );
        })}
      </ol>

      <p className="text-sm">
        <span className="font-semibold text-espresso">
          {ORDER_STATUS_LABELS[status]}
        </span>
        <span className="text-muted">
          {" "}
          — шаг {currentIndex + 1} из {FLOW.length}
          {STEP_HINTS[status] ? `, ${STEP_HINTS[status].toLowerCase()}` : ""}
        </span>
      </p>
    </div>
  );
}
