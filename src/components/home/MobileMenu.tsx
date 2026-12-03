"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { cn } from "@/lib/utils/cn";
import { CartButton } from "./CartButton";
import { isNavLinkActive, navLinks } from "./navLinks";

// Фокусируемые элементы панели: по ним ходит ловушка Tab
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const PANEL_ID = "mobile-menu-panel";

/** Мобильное меню витрины: выезжающая панель с ловушкой фокуса и блокировкой скролла */
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  // Смена маршрута закрывает панель — иначе меню висит над открытой страницей
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setOpen(false);
  }
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const { isAuthenticated, hydrated } = useCustomerAuth();

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    // Страница под панелью не скроллится — запоминаем прежнее значение и возвращаем
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusable = () =>
      Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ??
          [],
      );

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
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
    // Фокус на кнопке закрытия: первый шаг Tab уводит к пунктам меню
    (closeRef.current ?? focusable()[0])?.focus();

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label="Открыть меню"
        aria-expanded={open}
        aria-controls={PANEL_ID}
        onClick={() => setOpen(true)}
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "px-2")}
      >
        <Menu className="h-6 w-6" aria-hidden="true" />
      </button>

      {open ? (
        <div className="z-modal fixed inset-0">
          <div
            className="bg-ink-900/40 absolute inset-0"
            onClick={() => setOpen(false)}
            aria-hidden="true"
            data-testid="mobile-menu-overlay"
          />
          <div
            ref={panelRef}
            id={PANEL_ID}
            role="dialog"
            aria-modal="true"
            aria-label="Меню витрины"
            className="bg-cream-50 absolute top-0 right-0 flex h-full w-72 max-w-[85%] flex-col gap-1 overflow-y-auto p-5 shadow-xl"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-ink-900 font-serif text-lg font-bold">
                Меню
              </span>
              <div className="flex items-center gap-1">
                <CartButton />
                <button
                  ref={closeRef}
                  type="button"
                  aria-label="Закрыть меню"
                  onClick={() => setOpen(false)}
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "sm" }),
                    "px-2",
                  )}
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <nav
              aria-label="Мобильное навигация"
              className="flex flex-col gap-1"
            >
              {navLinks.map((link) => {
                const active = isNavLinkActive(link.href, pathname);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rounded-lg px-3 py-2.5 text-base transition-colors",
                      active
                        ? "bg-blush-100 text-blush-700 font-semibold"
                        : "text-ink-700 hover:bg-cream-200",
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <Link
              href={hydrated && isAuthenticated ? "/cabinet" : "/login"}
              onClick={() => setOpen(false)}
              className={cn(
                buttonVariants({ variant: "outline", size: "md" }),
                "mt-3 w-full",
              )}
            >
              {hydrated && isAuthenticated ? "Мои заявки" : "Войти"}
            </Link>
            <Link
              href="/order"
              onClick={() => setOpen(false)}
              className={cn(buttonVariants({ size: "md" }), "mt-2 w-full")}
            >
              Оформить заявку
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
