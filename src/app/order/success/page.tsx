"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CalendarClock, Cake, MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { AskQuestionLink } from "@/components/catalog/AskQuestionLink";
import { formatMoney } from "@/lib/utils/money";

/** Ожидание параметров заявки: скелетон в палитре витрины */
function SuccessFallback() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-16">
      <div
        role="status"
        aria-live="polite"
        className="grid justify-items-center gap-4"
      >
        <Skeleton className="h-16 w-16 rounded-full" />
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-72" />
        <span className="sr-only">Загружаем данные заявки…</span>
      </div>
    </div>
  );
}

/** Прямой заход без параметров: понятное состояние вместо прочерков */
function MissingOrder() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-16 text-center">
      <h1 className="text-espresso font-serif text-3xl font-bold sm:text-4xl">
        Заявка не найдена
      </h1>
      <p className="text-muted mt-4">
        Похоже, страница открыта напрямую или ссылка устарела. Номер заявки есть
        в письме, которое мы отправили на ваш email.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/cakes">
          <Button size="lg">В каталог</Button>
        </Link>
        <Link href="/login">
          <Button variant="outline" size="lg">
            Открыть кабинет покупателя
          </Button>
        </Link>
      </div>
    </div>
  );
}

/** Страница успешной заявки: номер, суммы и следующие шаги */
function SuccessContent() {
  const params = useSearchParams();
  const number = params.get("number");
  const total = params.get("total");
  const prepay = params.get("prepay");
  if (!number) return <MissingOrder />;

  const totalNum = Number(total);
  const prepayNum = Number(prepay);
  const rest =
    Number.isFinite(totalNum) && Number.isFinite(prepayNum)
      ? totalNum - prepayNum
      : null;

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-16">
      {/* Появление карточки — CSS-анимация токена, её гасит prefers-reduced-motion */}
      <div className="animate-reveal grid justify-items-center gap-loose text-center">
        <span
          aria-hidden="true"
          className="bg-gold-200 text-blush-deep flex h-18 w-18 items-center justify-center rounded-full"
        >
          <Cake className="h-icon w-icon" />
        </span>
        <h1 className="text-espresso font-serif text-h1 font-bold text-balance">
          Заявка принята
        </h1>
        <p className="text-subtle text-sm">Номер заявки</p>
        <p className="money text-blush-deep font-serif text-stat leading-none font-bold">
          {number}
        </p>
      </div>

      {total ? (
        <dl className="border-line-subtle mx-auto mt-loose grid max-w-sm gap-snug rounded-card border bg-surface p-card text-sm">
          <div className="flex justify-between gap-snug">
            <dt className="text-subtle">Итого</dt>
            <dd className="font-medium">{formatMoney(Number(total))}</dd>
          </div>
          {prepay ? (
            <div className="flex justify-between gap-snug">
              <dt className="text-subtle">Предоплата (ориентир)</dt>
              <dd className="font-medium">{formatMoney(Number(prepay))}</dd>
            </div>
          ) : null}
          {rest !== null ? (
            <div className="border-line-subtle flex justify-between gap-snug border-t pt-2.5">
              <dt className="text-subtle">Остаток при получении</dt>
              <dd className="font-medium">{formatMoney(rest)}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}

      {/* Дальнейшие шаги без выдуманных сроков: только то, что обещано клиенту */}
      <section className="mx-auto mt-7 max-w-md text-left">
        <h2 className="font-serif text-lg font-semibold">Что дальше</h2>
        <ol className="mt-snug grid gap-2.5">
          <li className="border-line-subtle flex gap-snug rounded-card border bg-surface p-3.5 text-sm">
            <Phone
              aria-hidden="true"
              className="text-blush-deep mt-tightest h-icon w-icon shrink-0"
            />
            <span>
              Продавец свяжется с вами по указанному каналу и подтвердит детали
              заявки.
            </span>
          </li>
          ...
          <li className="border-line-subtle flex gap-snug rounded-card border bg-surface p-3.5 text-sm">
            <CalendarClock
              aria-hidden="true"
              className="text-blush-deep mt-tightest h-icon w-icon shrink-0"
            />
            <span>
              Дату и интервал получения согласуем с вами — календарь заявки
              откроется в кабинете.
            </span>
          </li>
          <li className="border-line-subtle flex gap-snug rounded-card border bg-surface p-3.5 text-sm">
            <MessageCircle
              aria-hidden="true"
              className="text-blush-deep mt-tightest h-icon w-icon shrink-0"
            />
            <span>
              Вопросы по оформлению можно задать в переписке — ответим там же.
            </span>
          </li>
        </ol>
        <div className="mt-3.5">
          <AskQuestionLink />
        </div>
      </section>

      <p className="text-subtle mt-loose text-sm">
        Письмо с деталями отправлено на ваш email. Итог и предоплата считаются
        по прайсу на сервере и подтверждаются при связи.
      </p>

      <div className="mt-loose flex flex-wrap justify-center gap-snug">
        {/* Вход по коду на email открывает кабинет покупателя с историей заявок */}
        <Link href="/login">
          <Button size="lg">Открыть кабинет покупателя</Button>
        </Link>
        <Link href="/cakes">
          <Button variant="outline" size="lg">
            В каталог
          </Button>
        </Link>
      </div>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<SuccessFallback />}>
      <SuccessContent />
    </Suspense>
  );
}
