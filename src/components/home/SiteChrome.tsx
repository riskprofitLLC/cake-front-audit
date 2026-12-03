"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";

/** Кабинет продавца живёт в своей оболочке — публичные шапка и подвал там не нужны */
function isAdminRoute(pathname: string | null): boolean {
  return Boolean(pathname?.startsWith("/admin"));
}

/** Оболочка витрины: шапка, содержимое страницы и подвал */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const admin = isAdminRoute(pathname);

  return (
    <>
      {admin ? null : <SiteHeader />}
      <main id="main" className="flex-1">
        {children}
      </main>
      {admin ? null : <SiteFooter />}
    </>
  );
}
