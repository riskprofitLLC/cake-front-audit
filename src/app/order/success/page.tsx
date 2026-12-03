"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CalendarClock, MessageCircle, Phone } from "lucide-react";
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
      <h1 className="text-ink-900 font-serif text-3xl font-bold sm:text-4xl">
        Заявка не найдена
      </h1>
      <p className="text-ink-500 mt-4">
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
  // Появление карточки рисуем переходом — его гасит prefers-reduced-motion
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setShown(true), 30);
    return () => window.clearTimeout(timer);
  }, []);

  if (!number) return <MissingOrder />;

  const totalNum = Number(total);
  const prepayNum = Number(prepay);
  const rest =
    Number.isFinite(totalNum) && Number.isFinite(prepayNum)
      ? totalNum - prepayNum
      : null;

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-16">
      <div
        className={
          "grid justify-items-center gap-[18px] text-center transition-all " +
          "duration-[900ms] ease-out " +
          (shown
            ? "translate-y-[0px] scale-[1] opacity-[1]"
            : "translate-y-[6px] scale-[.9] opacity-[0]")
        }
      >
        <span
          aria-hidden="true"
          className={
            "flex h-[72px] w-[72px] items-center justify-center rounded-full " +
            "bg-gold-200 text-[32px] transition-transform duration-[900ms] ease-out " +
            (shown ? "scale-[1]" : "scale-[.6]")
          }
        >
          🎂
        </span>
        <h1 className="text-ink font-serif text-[32px] font-bold text-balance sm:text-[40px]">
          Заявка принята
        </h1>
        <p className="text-ink-400 text-sm">Номер заявки</p>
        <p className="text-blush-700 font-serif text-[40px] leading-none font-bold tabular-nums">
          {number}
        </p>
      </div>

      {total ? (
        <dl className="border-cream-200 mx-auto mt-[28px] grid max-w-sm gap-[10px] rounded-xl border bg-white p-[20px] text-sm">
          <div className="flex justify-between gap-[16px]">
            <dt className="text-ink-400">Итого</dt>
            <dd className="font-medium">{formatMoney(Number(total))}</dd>
          </div>
          {prepay ? (
            <div className="flex justify-between gap-[16px]">
              <dt className="text-ink-400">Предоплата (ориентир)</dt>
              <dd className="font-medium">{formatMoney(Number(prepay))}</dd>
            </div>
          ) : null}
          {rest !== null ? (
            <div className="border-cream-200 flex justify-between gap-[16px] border-t pt-[10px]">
              <dt className="text-ink-400">Остаток при получении</dt>
              <dd className="font-medium">{formatMoney(rest)}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}

      {/* Дальнейшие шаги без выдуманных сроков: только то, что обещано клиенту */}
      <section className="mx-auto mt-[28px] max-w-md text-left">
        <h2 className="font-serif text-lg font-semibold">Что дальше</h2>
        <ol className="mt-[12px] grid gap-[10px]">
          <li className="border-cream-200 flex gap-[12px] rounded-xl border bg-white p-[14px] text-sm">
            <Phone
              aria-hidden="true"
              className="text-blush-700 mt-[2px] h-[18px] w-[18px] shrink-0"
            />
            <span>
              Продавец свяжется с вами по указанному каналу и подтвердит детали
              заявки.
            </span>
          </li>
          ...
          <li className="border-cream-200 flex gap-[12px] rounded-xl border bg-white p-[14px] text-sm">
            <CalendarClock
              aria-hidden="true"
              className="text-blush-700 mt-[2px] h-[18px] w-[18px] shrink-0"
            />
            <span>
              Дату и интервал получения согласуем с вами — календарь заявки
              откроется в кабинете.
            </span>
          </li>
          <li className="border-cream-200 flex gap-[12px] rounded-xl border bg-white p-[14px] text-sm">
            <MessageCircle
              aria-hidden="true"
              className="text-blush-700 mt-[2px] h-[18px] w-[18px] shrink-0"
            />
            <span>
              Вопросы по оформлению можно задать в переписке — ответим там же.
            </span>
          </li>
        </ol>
        <div className="mt-[14px]">
          <AskQuestionLink />
        </div>
      </section>

      <p className="text-ink-400 mt-[24px] text-sm">
        Письмо с деталями отправлено на ваш email. Итог и предоплата считаются
        по прайсу на сервере и подтверждаются при связи.
      </p>

      <div className="mt-[24px] flex flex-wrap justify-center gap-[12px]">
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
