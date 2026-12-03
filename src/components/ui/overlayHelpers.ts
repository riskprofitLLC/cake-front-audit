import { useEffect, useRef, type RefObject } from "react";

/** Управляющие элементы окна: по ним ходит ловушка Tab */
export const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Элементы окна кроме кнопки закрытия: им отдаём стартовый фокус */
export const CONTENT_FOCUSABLE_SELECTOR = FOCUSABLE_SELECTOR.split(", ")
  .map((part) => `${part}:not([data-dialog-close])`)
  .join(", ");

// Счётчик открытых окон: прокрутку возвращаем, когда закрылось последнее
let scrollLocks = 0;
let previousOverflow = "";

/** Блокировка прокрутки страницы под модальным окном */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    if (scrollLocks === 0) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    scrollLocks += 1;
    return () => {
      scrollLocks -= 1;
      if (scrollLocks === 0) document.body.style.overflow = previousOverflow;
    };
  }, [active]);
}

/** Ловушка фокуса: старт на первом управляющем элементе, Tab по кругу, Esc закрывает */
export function useModalFocus(
  panelRef: RefObject<HTMLElement | null>,
  active: boolean,
  onClose: () => void,
) {
  // Колбэк держим в ref, чтобы смена идентичности onClose не перезапускала эффект
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!active) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;

    const items = () =>
      Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? [],
      );

    // Фокус уходит на первый содержательный элемент, затем на крестик, затем на панель
    const content =
      panelRef.current?.querySelector<HTMLElement>(CONTENT_FOCUSABLE_SELECTOR) ??
      items()[0];
    (content ?? panelRef.current)?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = items();
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const activeElement = document.activeElement;
      if (
        event.shiftKey &&
        (activeElement === first || !panelRef.current?.contains(activeElement))
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [active, panelRef]);
}
