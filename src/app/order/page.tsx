import type { Metadata } from "next";
import { OrderForm } from "./OrderForm";

export const metadata: Metadata = {
  title: "Оформить заявку",
  description: "Заявка на торт без регистрации: контакты, дата, доставка или самовывоз.",
};

/** Оформление заявки по составу корзины (этап F6) */
export default function OrderPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <h1 className="font-serif text-3xl font-bold text-ink-900 sm:text-4xl">
        Оформить заявку
      </h1>
      <p className="mt-3 max-w-2xl text-ink-500">
        Регистрация не нужна: аккаунт создастся автоматически по email из этой формы.
        Продавец свяжется с вами для подтверждения.
      </p>
      <div className="mt-8">
        <OrderForm />
      </div>
    </div>
  );
}