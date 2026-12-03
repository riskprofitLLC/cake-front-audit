"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Clock, MapPin, Truck } from "lucide-react";
import { publicGet } from "@/lib/api/http";
import type { PublicSettings } from "@/lib/api/types";
import { formatMoney } from "@/lib/utils/money";
import { Skeleton } from "@/components/ui/Skeleton";
import { BrandMark } from "./BrandMark";

/** Ссылки на разделы витрины в подвале */
const catalogLinks = [
  { href: "/cakes", label: "Все торты" },
  { href: "/#how-to-order", label: "Как заказать" },
  { href: "/#reviews", label: "Отзывы" },
  { href: "/#faq", label: "Частые вопросы" },
];

/** Ссылки на кабинет покупателя и связь с продавцом */
const cabinetLinks = [
  { href: "/order", label: "Оформить заявку" },
  { href: "/cabinet", label: "Мои заявки" },
  { href: "/chat", label: "Задать вопрос" },
  { href: "/login", label: "Вход по коду" },
];

/** Подвал витрины: разделы, условия получения и контакты из публичных настроек */
export function SiteFooter() {
  const { data } = useQuery({
    queryKey: ["settings", "public"],
    queryFn: async () => publicGet<PublicSettings>("/settings/public"),
    staleTime: 5 * 60_000,
  });

  return (
    <footer className="border-line-subtle bg-cream-100 mt-16 border-t">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:py-12 lg:grid-cols-4">
        <div className="flex flex-col gap-3">
          <Link
            href="/"
            className="text-ink-900 flex items-center gap-2 font-serif text-lg font-bold"
          >
            <BrandMark className="text-blush-700 h-7 w-7" />
            Сладкая жизнь
          </Link>
          <p className="text-ink-500 text-sm">
            Торты и десерты на заказ из натуральных ингредиентов. Цена за
            килограмм, ручная работа, индивидуальный декор.
          </p>
          <p className="text-ink-500 text-sm">
            Заявку можно оформить в любое время — продавец свяжется с вами и
            согласует детали.
          </p>
        </div>

        <nav aria-label="Разделы витрины" className="flex flex-col gap-3">
          <h2 className="text-ink-900 font-serif text-base font-semibold">
            Витрина
          </h2>
          <ul className="flex flex-col gap-2 text-sm">
            {catalogLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-ink-500 hover:text-blush-700"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Кабинет покупателя" className="flex flex-col gap-3">
          <ul className="flex flex-col gap-2 text-sm">
            {cabinetLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-ink-500 hover:text-blush-700"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex flex-col gap-3 text-sm">
          <h2 className="text-ink-900 font-serif text-base font-semibold">
            Самовывоз и доставка
          </h2>
          {data ? (
            <>
              <p className="text-ink-500 flex items-start gap-2">
                <MapPin
                  className="text-blush-700 mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{data.pickupAddress}</span>
              </p>
              <p className="text-ink-500 flex items-start gap-2">
                <Truck
                  className="text-blush-700 mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>Доставка — {formatMoney(data.deliveryPrice)}</span>
              </p>
              {data.deliverySlots.length > 0 ? (
                <p className="text-ink-500 flex items-start gap-2">
                  <Clock
                    className="text-blush-700 mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  Интервалы доставки: {data.deliverySlots.join(", ")}
                </p>
              ) : null}
            </>
          ) : (
            <>
              <Skeleton className="h-5 w-56" />
              <Skeleton className="h-5 w-40" />
            </>
          )}
        </div>
      </div>

      <div className="border-line-subtle border-t">
        <div className="text-ink-400 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs">
          <p>© {new Date().getFullYear()} Сладкая жизнь</p>
          <p>
            Онлайн-оплаты нет: предоплату и оплату при получении согласуете с
            продавцом
          </p>
        </div>
      </div>
    </footer>
  );
}
