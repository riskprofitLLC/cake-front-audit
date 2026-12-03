"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils/cn";

// Фокусируемые элементы ящика: по ним ходит ловушка Tab
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Правый выдвижной ящик поверх страницы: затемнение, ловушка фокуса, блокировка скролла */
export function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  // Колбэк держим в ref, чтобы смена идентичности onClose не перезапускала эффект
  const onCloseRef = useRef(onClose);
  // Появление ящика рисуем переходом, а не мгновенным скачком
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Ящик отрисовывается заново при каждом открытии — сбрасываем анимацию рендером
  if (!open && entered) setEntered(false);

  useEffect(() => {
    if (!open) return;
    // Элемент, с которого открыли ящик, — ему и вернём фокус при закрытии
    const previouslyFocused = document.activeElement as HTMLElement | null;
    // Скролл страницы под ящиком блокируем вместе с компенсацией полосы прокрутки
    const scrollLock = {
      overflow: document.body.style.overflow,
      paddingRight: document.body.style.paddingRight,
    };
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;

    const frame = requestAnimationFrame(() => setEntered(true));
    // Фокус уходит на первый управляющий элемент панели
    const firstControl =
      panelRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    firstControl?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      // Ловушка фокуса: Tab ходит по кругу внутри панели
      const items = Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ??
          [],
      );
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (
        event.shiftKey &&
        (active === first || !panelRef.current?.contains(active))
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = scrollLock.overflow;
      document.body.style.paddingRight = scrollLock.paddingRight;
      previouslyFocused?.focus();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          "bg-ink-900/40 absolute inset-0 transition-opacity duration-200",
          entered ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "border-cream-200 absolute inset-y-0 right-0 flex h-full w-full max-w-md flex-col border-l bg-white shadow-xl transition-transform duration-300",
          entered ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="border-cream-200 flex items-start justify-between gap-4 border-b p-5">
          <h2 id={titleId} className="font-serif text-xl font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="text-ink-400 hover:bg-cream-100 hover:text-ink-700 rounded-lg p-1"
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>
        <div className="flex min-h-[55vh] flex-col gap-[18px] overflow-y-auto p-[18px]">
          {children}
        </div>
        {footer ? (
          <div className="border-cream-200 border-t bg-white px-[18px] py-[14px]">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
