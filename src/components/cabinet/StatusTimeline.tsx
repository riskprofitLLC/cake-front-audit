"use client";

import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { ORDER_STATUS_LABELS } from "@/components/admin/statusMeta";
import type { OrderStatus } from "@/lib/api/types";

/** Путь заявки по статусам контракта; отмена — отдельная ветка */
const FLOW: OrderStatus[] = ["NEW", "CONFIRMED", "IN_PROGRESS", "READY", "DONE"];

const STEP_HINTS: Partial<Record<OrderStatus, string>> = {
  NEW: "продавец свяжется с вами",
  CONFIRMED: "условия и предоплата согласованы",
  IN_PROGRESS: "торт в работе",
  READY: "торт готов к выдаче",
};

/** Таймлайн статусов заявки: шаги пути контракта и отдельная ветка отмены */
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
        <p className="text-danger flex items-center gap-1.5 text-sm font-medium">
          <X className="h-4 w-4" aria-hidden="true" />
          Заявка отменена
        </p>
        <div
          className="bg-cream-200 relative h-1.5 rounded-full"
          role="img"
          aria-label="Заявка отменена"
        >
          <div className="bg-danger/50 absolute inset-y-0 left-0 w-full rounded-full" />
        </div>
        <p className="text-muted text-xs">
          Если передумаете — оформите новую заявку в каталоге.
        </p>
      </div>
    );
  }

  const currentIndex = FLOW.indexOf(status);
  const hint = STEP_HINTS[status];

  return (
    <div className={cn("grid gap-2", className)}>
      {/* Дорожка шагов: точки с номерами, соединители и подписи под ними */}
      <ol className="grid grid-cols-5 gap-1" aria-label="Ход заявки">
        {FLOW.map((step, index) => {
          const done = index < currentIndex;
          const current = index === currentIndex;
          return (
            <li
              key={step}
              aria-label={`${ORDER_STATUS_LABELS[step]}${
                current ? " — текущий статус" : done ? " — пройден" : ""
              }`}
              className="relative flex flex-col items-center gap-1.5"
            >
              {index < FLOW.length - 1 ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-[10px] left-[calc(50%+14px)] h-[3px] rounded-full",
                    "right-[calc(-50%+14px)]",
                    done ? "bg-gold-500" : "bg-cream-200",
                  )}
                />
              ) : null}
              <span
                aria-hidden="true"
                className={cn(
                  "relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold",
                  done && "border-gold-500 bg-gold-500 text-white",
                  current &&
                    "border-gold-500 bg-surface text-gold-700 ring-gold-500/40 ring-4",
                  !done && !current && "border-line bg-surface text-muted",
                )}
              >
                {done ? <Check className="h-3 w-3" /> : index + 1}
              </span>
              {/* Подписи шагов — только с планшета: на 360 они не читаемы */}
              <span
                aria-hidden="true"
                className={cn(
                  "hidden text-center text-[11px] leading-tight sm:block",
                  current ? "font-semibold text-espresso" : "text-muted",
                )}
              >
                {ORDER_STATUS_LABELS[step]}
              </span>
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
          {hint ? `, ${hint}` : ""}
        </span>
      </p>
    </div>
  );
}