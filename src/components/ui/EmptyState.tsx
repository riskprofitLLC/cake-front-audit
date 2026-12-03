import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { EmptyStateIllustration } from "./EmptyStateIllustration";

/** Пустое состояние: ничего не найдено, корзина пуста */
export function EmptyState({
  title,
  description,
  action,
  illustration = true,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  illustration?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-card border border-dashed",
        "border-line bg-surface-sunken/60 px-6 py-12 text-center",
        className,
      )}
    >
      {illustration ? <EmptyStateIllustration className="mb-4" /> : null}
      <p className="font-serif text-h3 font-semibold text-espresso">{title}</p>
      {description ? (
        <p className="mt-2 max-w-md text-sm text-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
