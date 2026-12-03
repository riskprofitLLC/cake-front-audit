import Link from "next/link";
import { buttonVariants } from "@/components/ui/Button";
import { SectionContainer } from "./SectionContainer";

/** Шаги заказа: от выбора торта до получения */
const steps = [
  {
    title: "Выберите торт",
    text: "Откройте каталог, сравните начинки и цены за килограмм. В карточке — состав, срок изготовления и границы веса.",
  },
  {
    title: "Соберите заявку",
    text: "Укажите массу, дату и способ получения. Надпись на торте и пожелания — отдельными полями, ничего не забудется.",
  },
  {
    title: "Согласуйте детали",
    text: "Продавец позвонит или напишет в мессенджер, уточнит декор и назовёт сумму предоплаты. Онлайн-оплаты нет.",
  },
  {
    title: "Получите заказ",
    text: "Заберёте самовывозом или закажете доставку в удобный интервал. Статус заявки виден в личном кабинете.",
  },
];

/** Секция «Как сделать заказ»: таймлайн из четырёх шагов */
export function HowToOrderSection() {
  return (
    <SectionContainer
      id="how-to-order"
      title="Как сделать заказ"
      subtitle="Четыре шага — и торт ваш. Оплата на сайте не требуется, всё согласуется с продавцом."
      className="bg-cream-100"
      action={
        <Link
          href="/cakes"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Выбрать торт
        </Link>
      }
    >
      <div className="relative">
        <div
          aria-hidden="true"
          className="bg-cream-300 absolute top-5 right-0 left-0 hidden h-px lg:block"
        />
        <ol className="relative grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <li key={step.title} className="relative flex flex-col gap-2">
              <span className="border-line text-blush-700 bg-surface shadow-card flex h-10 w-10 items-center justify-center rounded-full border font-serif text-base font-bold">
                {index + 1}
              </span>
              <h3 className="mt-1 font-serif text-lg font-semibold">
                {step.title}
              </h3>
              <p className="text-ink-500 text-sm">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </SectionContainer>
  );
}
