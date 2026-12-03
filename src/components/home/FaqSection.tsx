"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { SectionContainer } from "./SectionContainer";

/** Частые вопросы витрины */
const faq = [
  {
    q: "За сколько дней нужно заказывать торт?",
    a:
      "От 1 до 3 дней в зависимости от торта — срок указан в карточке каждого. " +
      "Сложный декор лучше обсуждать заранее, чтобы согласовать эскиз.",
  },
  {
    q: "Как считается стоимость?",
    a:
      "Прайс — за 1 килограмм. Вы выбираете массу в пределах min/max товара, " +
      "итог = цена за кг × масса. Доставка добавляется фиксированной суммой, " +
      "при самовывозе вы её не оплачиваете.",
  },
  {
    q: "Нужна ли предоплата?",
    a:
      "Обычно 50% от стоимости тортов, у части товаров свой процент — он показан " +
      "в карточке. Онлайн-оплаты нет: переводите удобным способом по договорённости " +
      "с продавцом.",
  },
  {
    q: "Можно ли изменить состав или надпись?",
    a:
      "Да. Начинку, цвет крема и надпись согласуем до начала работы — напишите " +
      "пожелания в поле «комментарий» при оформлении заявки или в переписке.",
  },
  {
    q: "Что если торт не понравился?",
    a:
      "Напишите продавцу в день получения: разберёмся и предложим замену или скидку " +
      "на следующий заказ. Просим не тянуть с обратной связью — так мы быстрее всё решим.",
  },
];

/** FAQ аккордеоном на главной: раскрытие с анимацией и клавиатурой */
export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <SectionContainer
      id="faq"
      title="Частые вопросы"
      subtitle="Коротко о сроках, ценах, предоплате и правках."
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-3">
        {faq.map((item, index) => {
          const open = openIndex === index;
          return (
            <div
              key={item.q}
              className={cn(
                "rounded-card bg-surface shadow-card overflow-hidden border transition-colors",
                open ? "border-blush-200" : "border-line-subtle",
              )}
            >
              <h3>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={`faq-panel-${index}`}
                  id={`faq-trigger-${index}`}
                  onClick={() => setOpenIndex(open ? null : index)}
                  className="text-ink-900 flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-serif text-base font-semibold"
                >
                  {item.q}
                  <ChevronDown
                    className={cn(
                      "text-blush-700 h-5 w-5 shrink-0 transition-transform duration-300",
                      open && "rotate-180",
                    )}
                    aria-hidden="true"
                  />
                </button>
              </h3>
              {/* Свёрнутый ответ убран из таб-порядка и из дерева доступности */}
              <div
                id={`faq-panel-${index}`}
                role="region"
                aria-labelledby={`faq-trigger-${index}`}
                inert={!open}
                className={cn(
                  "grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none",
                  open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                )}
              >
                <div className="overflow-hidden">
                  <p className="text-ink-500 px-5 pb-4 text-sm">{item.a}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </SectionContainer>
  );
}
