"use client";

import { X } from "lucide-react";
import { useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { useModalFocus, useScrollLock } from "./overlayHelpers";

/** Боковая панель: корзина и детали заявки; поведение как у Dialog */
export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  className,
  // Во время отправки панель не закрывается ни кликом по фону, ни Esc
  busy = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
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
    <div className="fixed inset-0 z-drawer">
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
          "animate-drawer-in absolute inset-y-0 right-0 flex h-full w-full max-w-md",
          "flex-col border-l border-line-subtle bg-surface shadow-pop",
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line-subtle p-6">
          <div>
            <h2 id={titleId} className="font-serif text-h3 font-semibold text-espresso">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="mt-1 text-sm text-muted">
                {description}
              </p>
            ) : null}
          </div>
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
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
        {footer ? (
          <div className="border-t border-line-subtle bg-surface-muted p-6">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
