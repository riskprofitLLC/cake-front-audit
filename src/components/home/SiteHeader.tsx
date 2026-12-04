"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { buttonVariants } from "@/components/ui/Button";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { cn } from "@/lib/utils/cn";
import { BrandMark } from "./BrandMark";
import { CartButton } from "./CartButton";
import { MobileMenu } from "./MobileMenu";
import { isNavLinkActive, navLinks } from "./navLinks";

/** Шапка витрины: логотип, навигация, корзина и состояние входа покупателя */
export function SiteHeader() {
  const pathname = usePathname();
  const { isAuthenticated, hydrated } = useCustomerAuth();

  return (
    <header className="border-line-subtle/70 bg-cream-50/85 z-sticky sticky top-0 border-b backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4">
        <Link
          href="/"
          className="text-espresso flex items-center gap-2 font-serif text-lg font-bold"
        >
          <BrandMark className="text-blush-700 h-7 w-7" />
          Сладкая жизнь
        </Link>

        <nav
          aria-label="Основная навигация"
          className="hidden items-center gap-x-6 text-sm md:flex"
        >
          {navLinks.map((link) => {
            const active = isNavLinkActive(link.href, pathname);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "border-b-2 pb-0.5 transition-colors",
                  active
                    ? "border-blush-500 text-blush-700 font-semibold"
                    : "text-espresso hover:text-blush-700 border-transparent",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-x-1 sm:gap-x-2">
          <CartButton />
          <Link
            href={hydrated && isAuthenticated ? "/cabinet" : "/login"}
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "hidden sm:inline-flex",
            )}
          >
            {hydrated && isAuthenticated ? "Мои заявки" : "Войти"}
          </Link>
          <Link
            href="/order"
            className={cn(
              buttonVariants({ size: "sm" }),
              "hidden sm:inline-flex",
            )}
          >
            Оформить заявку
          </Link>
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
