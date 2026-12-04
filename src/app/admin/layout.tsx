"use client";

import Link from "next/link";
import {
  Cake,
  ClipboardList,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Star,
  Tags,
  X,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { adminApi } from "@/lib/api/adminClient";
import { useSellerAuth } from "@/store/sellerAuth";
import { Button } from "@/components/ui/Button";
import {
  useModalFocus,
  useScrollLock,
} from "@/components/ui/overlayHelpers";
import { Spinner } from "@/components/ui/Spinner";
import { cn } from "@/lib/utils/cn";

/** Разделы кабинета: ссылка, подпись меню и заголовок страницы */
const sections = [
  {
    href: "/admin",
    label: "Заявки",
    title: "Заявки",
    description:
      "Сводка по заявкам, фильтры по статусу и смена статуса по таблице переходов.",
    icon: ClipboardList,
  },
  {
    href: "/admin/products",
    label: "Товары",
    title: "Товары",
    description: "Витрина каталога: публикация, цены за килограмм и архив.",
    icon: Cake,
  },
  {
    href: "/admin/categories",
    label: "Категории",
    title: "Категории",
    description: "Группы каталога и порядок их показа на витрине.",
    icon: Tags,
  },
  {
    href: "/admin/reviews",
    label: "Отзывы",
    title: "Отзывы",
    description:
      "Модерация отзывов о выполненных заявках перед публикацией на витрине.",
    icon: Star,
  },
  {
    href: "/admin/settings",
    label: "Настройки",
    title: "Настройки",
    description:
      "Доставка, предоплата и интервалы — применяются к будущим заявкам.",
    icon: Package,
  },
  {
    href: "/admin/chats",
    label: "Переписка",
    title: "Переписка",
    description:
      "Диалоги покупателей из витрины и ответы кондитерской в том же окне.",
    icon: MessageSquare,
  },
] as const;

// Быстрые разделы нижней панели мобильного кабинета
const mobileQuick = ["/admin", "/admin/products", "/admin/reviews", "/admin/chats"];

function sectionOf(pathname: string) {
  if (pathname.startsWith("/admin/products")) return sections[1];
  if (pathname.startsWith("/admin/categories")) return sections[2];
  if (pathname.startsWith("/admin/reviews")) return sections[3];
  if (pathname.startsWith("/admin/settings")) return sections[4];
  if (pathname.startsWith("/admin/chats")) return sections[5];
  return sections[0];
}

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

/** Защищённый лейаут кабинета: без токена продавца уводим на вход (F7) */
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, hydrated, user, logout } = useSellerAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuPanelRef = useRef<HTMLDivElement>(null);
  // Смена раздела закрывает мобильное меню: сравниваем путь из рендера
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMenuOpen(false);
  }

  // Страницу входа показываем без сессии и без редиректа
  const isLoginPage = pathname === "/admin/login";

  useEffect(() => {
    if (hydrated && !isAuthenticated && !isLoginPage)
      router.replace("/admin/login");
  }, [hydrated, isAuthenticated, isLoginPage, router]);

  // Ловушка фокуса и блокировка скролла мобильного меню — общие хелперы оверлеев
  useScrollLock(menuOpen);
  useModalFocus(menuPanelRef, menuOpen, () => setMenuOpen(false));

  if (!hydrated || (!isAuthenticated && !isLoginPage)) {
    return (
      <div className="text-muted flex min-h-[60vh] items-center justify-center gap-3">
        <Spinner />
        Загрузка кабинета…
      </div>
    );
  }

  // На страницу входа оболочку кабинета не показываем
  if (isLoginPage) return <>{children}</>;

  const section = sectionOf(pathname);

  async function onLogout() {
    try {
      await adminApi.post("/auth/logout");
    } catch {
      // даже если запрос не прошёл, сессию закрываем локально
    }
    logout();
    router.replace("/admin/login");
  }

  const navClass = (active: boolean) =>
    cn(
      "flex items-center gap-3 rounded-control px-3 py-2.5 text-sm font-medium transition-colors",
      active
        ? "bg-gold-100 text-espresso shadow-card"
        : "text-muted hover:bg-cream-100 hover:text-espresso",
    );

  return (
    <div className="bg-surface-muted min-h-screen">
      <a
        href="#admin-content"
        className="focus-visible:ring-gold-500 sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:top-3 focus-visible:left-3 focus-visible:z-modal focus-visible:rounded-control focus-visible:bg-surface focus-visible:px-4 focus-visible:py-2 focus-visible:ring-2"
      >
        К основному содержанию
      </a>

      {/* Боковое меню кабинета — от десктопа и выше */}
      <aside className="border-line-subtle fixed inset-y-0 left-0 hidden w-72 flex-col border-r bg-surface lg:flex">
        <div className="border-line-subtle flex items-center gap-3 border-b px-6 py-5">
          <span className="bg-blush-500 flex h-10 w-10 items-center justify-center rounded-control text-white">
            <Cake className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>
            <span className="font-serif block text-lg leading-tight font-semibold">
              Сладкая жизнь
            </span>
            <span className="text-muted text-xs">Кабинет продавца</span>
          </span>
        </div>

        <nav aria-label="Разделы кабинета" className="flex-1 overflow-y-auto p-4">
          <ul className="grid gap-1">
            {sections.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(pathname, item.href) ? "page" : undefined}
                  className={navClass(isActive(pathname, item.href))}
                >
                  <item.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="border-line-subtle space-y-3 border-t p-4">
          <div>
            <p className="text-muted text-xs">Продавец</p>
            <p className="text-espresso text-sm font-medium">
              {user?.name ?? "Владелец"}
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            type="button"
            onClick={onLogout}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Выйти
          </Button>
        </div>
      </aside>

      {/* Верхняя панель мобильного кабинета */}
      <header className="border-line-subtle bg-surface/90 sticky top-0 z-sticky border-b backdrop-blur lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <span className="flex items-center gap-2">
            <span className="bg-blush-500 flex h-9 w-9 items-center justify-center rounded-control text-white">
              <Cake className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <span className="font-serif text-base font-semibold">
              Сладкая жизнь
            </span>
          </span>
          <Button
            variant="ghost"
            size="sm"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="admin-mobile-menu"
            aria-label={menuOpen ? "Закрыть меню кабинета" : "Открыть меню кабинета"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </Button>
        </div>
      </header>

      {/* Мобильное меню кабинета: панель поверх страницы, закрытие по Esc и клику вне */}
      {menuOpen ? (
        <div className="fixed inset-0 z-drawer lg:hidden">
          <div
            className="bg-ink-900/40 absolute inset-0"
            aria-hidden="true"
            onClick={() => setMenuOpen(false)}
          />
          <div
            ref={menuPanelRef}
            id="admin-mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Меню кабинета"
            className="border-line-subtle bg-surface relative flex h-full w-[86%] max-w-xs flex-col border-r"
          >
            <div className="border-line-subtle flex items-center justify-between gap-3 border-b px-4 py-4">
              <span className="font-serif text-lg font-semibold">Разделы</span>
              <Button
                variant="ghost"
                size="sm"
                type="button"
                aria-label="Закрыть меню кабинета"
                data-dialog-close="true"
                onClick={() => setMenuOpen(false)}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </Button>
            </div>
            <nav aria-label="Разделы кабинета" className="flex-1 overflow-y-auto p-4">
              <ul className="grid gap-1">
                {sections.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isActive(pathname, item.href) ? "page" : undefined}
                      className={navClass(isActive(pathname, item.href))}
                    >
                      <item.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="border-line-subtle space-y-3 border-t p-4">
              <div>
                <p className="text-muted text-xs">Продавец</p>
                <p className="text-espresso text-sm font-medium">
                  {user?.name ?? "Владелец"}
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                type="button"
                onClick={onLogout}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Выйти
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="lg:pl-72">
        <main
          id="admin-content"
          className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:pb-12"
        >
          {/* Единственный h1 страницы кабинета — заголовок текущего раздела */}
          <div className="border-line-subtle mb-6 border-b pb-5">
            <h1 className="font-serif text-h1">
              {section.title}
            </h1>
            <p className="text-muted mt-2 max-w-2xl text-sm">{section.description}</p>
          </div>
          {children}
        </main>
      </div>

      {/* Нижняя панель быстрых разделов мобильного кабинета */}
      <nav
        aria-label="Быстрые разделы кабинета"
        className="border-line-subtle bg-surface/95 fixed inset-x-0 bottom-0 z-sticky border-t backdrop-blur lg:hidden"
      >
        <ul className="flex items-stretch justify-around px-2 py-2">
          {mobileQuick.map((href) => {
            const item = sections.find((entry) => entry.href === href)!;
            const active = isActive(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-w-[64px] flex-col items-center gap-1 rounded-control px-3 py-2 text-xs font-medium",
                    active ? "text-gold-700" : "text-muted",
                  )}
                >
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
