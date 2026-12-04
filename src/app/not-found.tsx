import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/Button";
import { EmptyStateIllustration } from "@/components/ui/EmptyStateIllustration";

export const metadata: Metadata = {
  title: "Страница не найдена",
  description:
    "Такой страницы на сайте кондитерской «Сладкая жизнь» нет. Вернитесь к каталогу тортов или на главную.",
};

/** 404: страницы не существует — предлагаем понятные пути дальше */
export default function NotFound() {
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-20 text-center"
    >
      <EmptyStateIllustration className="mb-6" />
      <p className="text-muted text-sm">Ошибка 404</p>
      <h1 className="font-serif text-h1 mt-2">Такой страницы нет</h1>
      <p className="text-muted mt-3">
        Возможно, ссылка устарела или в адресе опечатка. Каталог тортов —
        по кнопке ниже, а вопросы можно задать продавцу в переписке.
      </p>
      {/* Ссылки оформлены как кнопки: вложенный button внутри ссылки недопустим */}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/cakes" className={buttonVariants()}>
          Смотреть торты
        </Link>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          На главную
        </Link>
      </div>
    </main>
  );
}