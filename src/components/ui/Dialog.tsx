"use client";

import { X } from "lucide-react";
import { useId, useRef } from "react";
import { cn } from "@/lib/utils/cn";
import { useModalFocus, useScrollLock } from "./overlayHelpers";

/** Модальное окно: блокировка прокрутки, ловушка фокуса, Esc и клик по фону */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  className,
  // Во время отправки окно не закрывается ни кликом по фону, ни Esc
  busy = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  busy?: boolean;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useScrollLock(open);
  useModalFocus(panelRef, open, busy ? () => {} : onClose);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-modal flex items-center justify-center p-4">
      <div
        className="animate-fade-in absolute inset-0 bg-espresso/45"
        onClick={busy ? undefined : onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={cn(
          "relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-panel",
          "border border-line-subtle bg-surface p-6 shadow-pop",
          className,
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={titleId} className="font-serif text-h3 font-semibold text-espresso">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            data-dialog-close="true"
            className="rounded-control p-1 text-muted transition-colors hover:bg-cream-100 hover:text-espresso"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {description ? (
          <p id={descriptionId} className="-mt-2 mb-4 text-sm text-muted">
            {description}
          </p>
        ) : null}
        {children}
      </div>
    </div>
  );
}
