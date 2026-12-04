"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm, useWatch, type UseFormSetError } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { AxiosError } from "axios";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Textarea } from "@/components/ui/Textarea";
import { Checkbox } from "@/components/ui/Checkbox";
import { RadioGroup, type RadioOption } from "@/components/ui/RadioGroup";
import { FieldError } from "@/components/ui/FieldError";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toast";
import { getApiErrorMessage } from "@/lib/api/client";
import type {
  ApiErrorBody,
  ContactMethod,
  CreateOrderDto,
  DeliveryMethod,
} from "@/lib/api/types";
import { formatMoney, toNumber } from "@/lib/utils/money";
import { cartCakesTotal, useCartStore } from "@/store/cart";
// Границы массы и проценты предоплаты — точечными запросами по слагам корзины
import {
  bakingDaysOf,
  prepaymentPercentOf,
  useCartProductIndex,
} from "@/components/catalog/queries";
import { orderSchema, type OrderFormValues } from "./schema";
import { DeliveryCalendar, addDays, toIsoDate } from "./DeliveryCalendar";
import { useCreateOrder, usePublicSettings } from "./queries";

const contactOptions: RadioOption[] = [
  { value: "PHONE", label: "Звонок" },
  { value: "TELEGRAM", label: "Telegram" },
  { value: "WHATSAPP", label: "WhatsApp" },
];

// Поля ошибок контракта → поля формы (NestJS присылает тексты с именами полей)
const FIELD_PATTERNS: [RegExp, keyof OrderFormValues][] = [
  [/customerEmail|email/i, "customerEmail"],
  [/customerName/i, "customerName"],
  [/phone/i, "phone"],
  [/contactMethod/i, "contactMethod"],
  [/deliveryMethod/i, "deliveryMethod"],
  [/address/i, "address"],
  [/desiredDate|date/i, "desiredDate"],
  [/deliverySlot|slot/i, "deliverySlot"],
  [/inscription/i, "inscription"],
  [/comment/i, "comment"],
];

/** Шаги чекаута: контакты → получение → дата и время → подтверждение */
export const CHECKOUT_STEPS = [
  { id: "contacts", title: "Контакты" },
  { id: "delivery", title: "Получение" },
  { id: "datetime", title: "Дата и время" },
  { id: "confirm", title: "Подтверждение" },
] as const;

export type CheckoutStepId = (typeof CHECKOUT_STEPS)[number]["id"];

// Поля каждого шага: по ним проверяем переход вперёд и прыжок к ошибке
const STEP_FIELDS: Record<CheckoutStepId, (keyof OrderFormValues)[]> = {
  contacts: ["customerName", "phone", "customerEmail"],
  delivery: ["deliveryMethod", "address"],
  datetime: ["desiredDate", "deliverySlot"],
  confirm: ["inscription", "comment", "consent"],
};

/** Форма заявки витрины: контакты, получение, дата и состав корзины */
export function OrderForm() {
  const router = useRouter();
  const toast = useToast();
  const items = useCartStore((state) => state.items);
  const clearCart = useCartStore((state) => state.clear);
  const settings = usePublicSettings();
  // Товары корзины точечными запросами по слагам — без загрузки всего каталога
  const { index: products } = useCartProductIndex(items);
  const createOrder = useCreateOrder();
  // Текущий шаг чекаута: контакты → получение → дата → подтверждение
  const [stepIndex, setStepIndex] = useState(0);
  const step = CHECKOUT_STEPS[stepIndex];
  const isLastStep = stepIndex === CHECKOUT_STEPS.length - 1;

  // Минимальная дата — сегодня плюс максимальный срок изготовления по товарам корзины
  const maxBakingDays = items.reduce(
    (max, item) => Math.max(max, bakingDaysOf(item, products[item.slug])),
    0,
  );
  const todayIso = toIsoDate(new Date());
  const minDate = addDays(todayIso, maxBakingDays);

  const cakesTotal = cartCakesTotal(items);
  const deliveryPriceNum = settings.data
    ? toNumber(settings.data.deliveryPrice)
    : 0;

  // Предоплата по контракту: процент каждого товара от стоимости его позиции
  const settingsPercent = settings.data
    ? Number(settings.data.prepaymentDefaultPercent)
    : undefined;
  const prepaymentTotal = items.reduce((sum, item) => {
    const percent = prepaymentPercentOf(
      item,
      products[item.slug],
      settingsPercent,
    );
    return (
      sum + Math.round(Number(item.pricePerKg) * item.weightKg * percent) / 100
    );
  }, 0);

  const form = useForm<OrderFormValues>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      customerEmail: "",
      customerName: "",
      phone: "",
      contactMethod: "PHONE",
      deliveryMethod: "DELIVERY",
      address: "",
      desiredDate: minDate,
      deliverySlot: "",
      inscription: "",
      comment: "",
      consent: false,
    },
  });

  const deliveryMethod = useWatch({
    control: form.control,
    name: "deliveryMethod",
  });
  const contactMethod = useWatch({
    control: form.control,
    name: "contactMethod",
  });
  const deliverySlot = useWatch({
    control: form.control,
    name: "deliverySlot",
  });
  const desiredDate = useWatch({ control: form.control, name: "desiredDate" });

  // Переход к шагу: назад свободно, вперёд — только после проверки пройденных шагов
  const goToStep = async (index: number) => {
    if (index <= stepIndex) {
      setStepIndex(index);
      return;
    }
    for (let current = stepIndex; current < index; current += 1) {
      const valid = await form.trigger(STEP_FIELDS[CHECKOUT_STEPS[current].id]);
      if (!valid) {
        setStepIndex(current);
        return;
      }
    }
    setStepIndex(index);
  };

  // Дата по умолчанию — ближайшая доступная; подтягиваем её, когда сроки товаров загрузились
  useEffect(() => {
    const current = form.getValues("desiredDate");
    if (!current || current < minDate) {
      form.setValue("desiredDate", minDate, { shouldValidate: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- форма и minDate стабильны между рендерами
  }, [minDate]);

  // Первый интервал доставки из настроек — значением по умолчанию
  useEffect(() => {
    const slots = settings.data?.deliverySlots ?? [];
    if (slots.length > 0 && !form.getValues("deliverySlot")) {
      form.setValue("deliverySlot", slots[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- подставляем только при загрузке настроек
  }, [settings.data]);

  const mapServerErrors = (
    error: unknown,
    setError: UseFormSetError<OrderFormValues>,
  ) => {
    const axiosError = error as AxiosError<ApiErrorBody>;
    const raw = axiosError?.response?.data?.message;
    const messages = Array.isArray(raw) ? raw : raw ? [raw] : [];
    const mappedFields: (keyof OrderFormValues)[] = [];
    for (const message of messages) {
      const found = FIELD_PATTERNS.find(([pattern]) => pattern.test(message));
      if (found) {
        setError(found[1], { message });
        mappedFields.push(found[1]);
      }
    }
    if (mappedFields.length === 0) {
      toast.show(getApiErrorMessage(error), "error");
      return;
    }
    // Ошибка поля с другого шага — открываем этот шаг, чтобы причина была видна
    const stepWithError = CHECKOUT_STEPS.findIndex(({ id }) =>
      STEP_FIELDS[id].some((field) => mappedFields.includes(field)),
    );
    if (stepWithError >= 0) setStepIndex(stepWithError);
  };

  const onSubmit = async (values: OrderFormValues) => {
    const payload: CreateOrderDto = {
      customerEmail: values.customerEmail.trim(),
      customerName: values.customerName.trim(),
      phone: values.phone.trim(),
      contactMethod: values.contactMethod as ContactMethod,
      deliveryMethod: values.deliveryMethod as DeliveryMethod,
      ...(values.deliveryMethod === "DELIVERY"
        ? { address: values.address?.trim() }
        : {}),
      desiredDate: values.desiredDate,
      deliverySlot: values.deliverySlot,
      ...(values.inscription?.trim()
        ? { inscription: values.inscription.trim() }
        : {}),
      ...(values.comment?.trim() ? { comment: values.comment.trim() } : {}),
      items: items.map((item) => ({
        productId: item.productId,
        weightKg: item.weightKg.toFixed(2),
      })),
    };
    try {
      const order = await createOrder.mutateAsync(payload);
      // Корзина чистится только после успешного ответа сервера
      clearCart();
      const params = new URLSearchParams({
        number: String(order.number),
        total: order.totalPrice,
        prepay: order.prepaymentAmount,
      });
      router.push(`/order/success?${params.toString()}`);
    } catch (error) {
      mapServerErrors(error, form.setError);
    }
  };

  // Ошибка на любом шаге — открываем именно его, чтобы причина была видна
  const onInvalid = (
    errors: Partial<Record<keyof OrderFormValues, unknown>>,
  ) => {
    const firstInvalid = CHECKOUT_STEPS.findIndex(({ id }) =>
      STEP_FIELDS[id].some((field) => errors[field]),
    );
    if (firstInvalid >= 0) setStepIndex(firstInvalid);
  };

  if (items.length === 0) {
    return (
      <EmptyState
        title="Корзина пуста"
        description="Добавьте торт из каталога — тогда здесь появится форма заявки."
        action={
          <Link href="/cakes">
            <Button variant="secondary">В каталог</Button>
          </Link>
        }
      />
    );
  }

  const total =
    cakesTotal + (deliveryMethod === "DELIVERY" ? deliveryPriceNum : 0);

  return (
    <div className="grid gap-8 pb-[76px] lg:grid-cols-[minmax(0,1fr)_320px] lg:pb-0">
      {/* Индикатор прогресса: пройденные шаги можно открыть заново */}
      <ol className="flex flex-wrap items-center gap-2 lg:col-span-2">
        {CHECKOUT_STEPS.map((item, index) => {
          const state =
            index < stepIndex
              ? "done"
              : index === stepIndex
                ? "current"
                : "next";
          return (
            <li key={item.id} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void goToStep(index)}
                aria-current={state === "current" ? "step" : undefined}
                className={
                  "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm " +
                  (state === "current"
                    ? "border-gold-500 bg-gold-200/40 text-espresso font-medium"
                    : state === "done"
                      ? "border-cream-300 text-espresso hover:bg-cream-100 bg-white"
                      : "border-cream-300 text-subtle bg-white")
                }
              >
                <span
                  aria-hidden="true"
                  className={
                    "flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold " +
                    (state === "current"
                      ? "bg-blush-500 text-cream-50"
                      : state === "done"
                        ? "bg-success-soft text-success"
                        : "bg-cream-100 text-subtle")
                  }
                >
                  {index + 1}
                </span>
                {item.title}
              </button>
              {index < CHECKOUT_STEPS.length - 1 ? (
                <span
                  aria-hidden="true"
                  className="bg-cream-100 h-px w-6 sm:w-10"
                />
              ) : null}
            </li>
          );
        })}
      </ol>
      <form
        onSubmit={form.handleSubmit(onSubmit, onInvalid)}
        className="grid gap-6"
        noValidate
      >
        {step.id === "contacts" ? (
          <fieldset className="grid gap-4">
            <legend className="font-serif text-lg font-semibold">
              Контактные данные
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="customerName" required>
                  Имя
                </Label>
                <Input
                  id="customerName"
                  autoComplete="name"
                  {...form.register("customerName")}
                />
                <FieldError
                  message={form.formState.errors.customerName?.message}
                />
              </div>
              <div>
                <Label htmlFor="phone" required>
                  Телефон
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+7 999 123-45-67"
                  {...form.register("phone")}
                />
                <FieldError message={form.formState.errors.phone?.message} />
              </div>
            </div>
            <div>
              <Label htmlFor="customerEmail" required>
                Email
              </Label>
              <Input
                id="customerEmail"
                type="email"
                autoComplete="email"
                {...form.register("customerEmail")}
              />
              <FieldError
                message={form.formState.errors.customerEmail?.message}
              />
              <p className="text-subtle mt-1 text-xs">
                На него придёт письмо о заявке; тот же email — вход в кабинет.
              </p>
            </div>
            <div>
              <span className="text-espresso mb-1.5 block text-sm font-medium">
                Удобный канал связи
              </span>
              <RadioGroup
                name="contactMethod"
                value={contactMethod}
                options={contactOptions}
                onChange={(value) =>
                  form.setValue("contactMethod", value as ContactMethod)
                }
              />
            </div>
          </fieldset>
        ) : null}

        {step.id === "delivery" ? (
          <fieldset className="grid gap-4">
            <legend className="font-serif text-lg font-semibold">
              Способ получения
            </legend>
            <RadioGroup
              name="deliveryMethod"
              value={deliveryMethod}
              options={[
                {
                  value: "DELIVERY",
                  label: "Доставка курьером",
                  hint: settings.data
                    ? `+${formatMoney(settings.data.deliveryPrice)}`
                    : undefined,
                },
                { value: "PICKUP", label: "Самовывоз" },
              ]}
              onChange={(value) =>
                form.setValue("deliveryMethod", value as DeliveryMethod)
              }
            />

            {deliveryMethod === "DELIVERY" ? (
              <div>
                <Label htmlFor="address" required>
                  Адрес доставки
                </Label>
                <Input
                  id="address"
                  autoComplete="street-address"
                  placeholder="Город, улица, дом, квартира"
                  {...form.register("address")}
                />
                <FieldError message={form.formState.errors.address?.message} />
              </div>
            ) : (
              <div className="bg-cream-100 text-espresso rounded-card p-4 text-sm">
                <span className="text-espresso block font-medium">
                  Пункт самовывоза
                </span>
                {settings.data?.pickupAddress ??
                  "Адрес уточняется — мы позвоним."}
              </div>
            )}
          </fieldset>
        ) : null}

        {step.id === "datetime" ? (
          <fieldset className="grid gap-4">
            <legend className="font-serif text-lg font-semibold">
              Дата и время
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <DeliveryCalendar
                value={desiredDate}
                minDate={minDate}
                onChange={(date) =>
                  form.setValue("desiredDate", date, { shouldValidate: true })
                }
              />
              <div>
                <span className="text-espresso mb-1.5 block text-sm font-medium">
                  Интервал получения
                </span>
                <RadioGroup
                  name="deliverySlot"
                  value={deliverySlot}
                  options={(settings.data?.deliverySlots ?? []).map((slot) => ({
                    value: slot,
                    label: slot,
                  }))}
                  onChange={(value) =>
                    form.setValue("deliverySlot", value, {
                      shouldValidate: true,
                    })
                  }
                />
                {settings.isPending ? (
                  <p className="text-subtle mt-2 text-xs">
                    Загружаем интервалы…
                  </p>
                ) : null}
                <FieldError
                  message={form.formState.errors.deliverySlot?.message}
                />
              </div>
            </div>
          </fieldset>
        ) : null}

        {step.id === "confirm" ? (
          <fieldset className="grid gap-4">
            <legend className="font-serif text-lg font-semibold">
              Пожелания
            </legend>
            <div>
              <Label htmlFor="inscription">Надпись на торте</Label>
              <Input
                id="inscription"
                maxLength={100}
                placeholder="Например: С днём рождения!"
                {...form.register("inscription")}
              />
              <FieldError
                message={form.formState.errors.inscription?.message}
              />
            </div>
            <div>
              <Label htmlFor="comment">Комментарий</Label>
              <Textarea
                id="comment"
                rows={3}
                maxLength={1000}
                placeholder="Пожелания по оформлению, времени звонка и прочее"
                {...form.register("comment")}
              />
              <FieldError message={form.formState.errors.comment?.message} />
            </div>
            <div>
              <Checkbox
                id="consent"
                {...form.register("consent")}
                label={
                  "Согласен на обработку персональных данных для оформления заявки"
                }
              />
              <FieldError message={form.formState.errors.consent?.message} />
            </div>
          </fieldset>
        ) : null}

        {/* Навигация шагов: назад свободно, вперёд — с проверкой заполненного */}
        <div className="flex flex-wrap items-center gap-3">
          {stepIndex > 0 ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() => void goToStep(stepIndex - 1)}
            >
              Назад
            </Button>
          ) : null}
          {isLastStep ? (
            <Button
              type="submit"
              size="lg"
              loading={createOrder.isPending}
              className="flex-1 sm:flex-none"
            >
              Отправить заявку
            </Button>
          ) : (
            <Button
              type="button"
              size="lg"
              onClick={() => void goToStep(stepIndex + 1)}
              className="flex-1 sm:flex-none"
            >
              Далее
            </Button>
          )}
        </div>

        {/* Мобильная сводка живёт внутри формы: иначе кнопка отправки не отправляет */}
        <div className="border-cream-200 fixed inset-x-0 bottom-0 z-40 flex items-center gap-snug border-t bg-white px-panel py-2.5 lg:hidden">
          <span className="sr-only">Сумма заявки</span>
          <span className="text-ink font-serif text-lg font-bold tabular-nums">
            {formatMoney(total)}
          </span>
          {isLastStep ? (
            <Button
              type="submit"
              size="md"
              loading={createOrder.isPending}
              aria-label="Отправить заявку и завершить"
              className="ml-auto"
            >
              Отправить
            </Button>
          ) : (
            <Button
              type="button"
              size="md"
              onClick={() => void goToStep(stepIndex + 1)}
              aria-label="Следующий шаг чекаута"
              className="ml-auto"
            >
              Далее
            </Button>
          )}
        </div>
      </form>

      <aside className="lg:sticky lg:top-6 lg:h-fit">
        <div className="border-cream-200 grid gap-3 rounded-2xl border bg-white p-5">
          <h2 className="font-serif text-lg font-semibold">Ваша заявка</h2>
          <ul className="grid gap-2 text-sm">
            {items.map((item) => (
              <li key={item.productId} className="flex justify-between gap-3">
                <span className="text-espresso">
                  {item.title} · {item.weightKg.toFixed(1)} кг
                </span>
                <span className="shrink-0 font-medium">
                  {formatMoney(Number(item.pricePerKg) * item.weightKg)}
                </span>
              </li>
            ))}
          </ul>
          <dl className="border-cream-200 grid gap-2 border-t pt-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Торты</dt>
              <dd>{formatMoney(cakesTotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Доставка</dt>
              <dd>
                {deliveryMethod === "DELIVERY"
                  ? formatMoney(deliveryPriceNum)
                  : "Самовывоз — 0 ₽"}
              </dd>
            </div>
            <div className="border-cream-200 flex justify-between border-t pt-2 font-semibold">
              <dt>Итого</dt>
              <dd className="font-serif text-lg">{formatMoney(total)}</dd>
            </div>
            <div className="text-muted flex justify-between">
              <dt>Предоплата (ориентир)</dt>
              <dd>{formatMoney(prepaymentTotal)}</dd>
            </div>
            <div className="text-muted flex justify-between">
              <dt>Остаток при получении</dt>
              <dd>{formatMoney(total - prepaymentTotal)}</dd>
            </div>
          </dl>
          <p className="text-subtle text-xs">
            Суммы — ориентир: итог считается по прайсу на сервере, предоплата
            обсуждается при подтверждении заявки.
          </p>
        </div>
      </aside>
    </div>
  );
}
