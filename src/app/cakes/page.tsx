import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogView } from "./CatalogView";

export const metadata: Metadata = {
  title: "Каталог тортов",
  description:
    "Торты, пирожные и подарочные наборы на заказ. Цена за килограмм, " +
    "выбор массы, доставка и самовывоз.",
};

/** Каталог витрины: поиск, категории, сортировка (этап F4) */
export default function CakesPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <h1 className="font-serif text-3xl font-bold text-ink-900 sm:text-4xl">
        Каталог тортов
      </h1>
      <p className="mt-3 max-w-2xl text-ink-500">
        Цена указана за килограмм — массу вы выбираете сами. Минимальный срок
        изготовления указан в карточке каждого торта.
      </p>
      <div className="mt-8">
        {/* Каталог читает параметры адреса — useSearchParams требует границу Suspense */}
        <Suspense>
          <CatalogView />
        </Suspense>
      </div>
    </div>
  );
}