"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/Button";
import { EmptyStateIllustration } from "@/components/ui/EmptyStateIllustration";

/** 500: сбой на странице — повтор попытки и связь с продавцом */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Подробности остаются в консоли браузера, пользователю — понятный текст
    console.error(error);
  }, [error]);

  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-20 text-center"
    >
      <EmptyStateIllustration className="mb-6" />
      <p className="text-muted text-sm">Ошибка 500</p>
      <h1 className="font-serif text-h1 mt-2">Что-то сломалось</h1>
      <p className="text-muted mt-3">
        Страница не загрузилась по нашей вине. Попробуйте повторить — обычно
        это помогает. Если повторится, напишите продавцу в переписке на сайте.
      </p>
      {/* Ссылка оформлена как кнопка: вложенный button внутри ссылки недопустим */}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button type="button" onClick={() => reset()}>
          Повторить
        </Button>
        <Link href="/cakes" className={buttonVariants({ variant: "outline" })}>
          В каталог тортов
        </Link>
      </div>
    </main>
  );
}