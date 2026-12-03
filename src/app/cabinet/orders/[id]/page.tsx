import type { Metadata } from "next";
import { OrderDetailPage } from "@/components/cabinet/OrderDetailPage";

export const metadata: Metadata = {
  title: "Заявка",
  description:
    "Состав заявки, разбивка сумм, фото готового торта и отзыв. " +
    "Отмена заявки и повтор заказа из кабинета покупателя.",
};

/** Заявка покупателя в кабинете (этап F15) */
export default async function CabinetOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10">
      <OrderDetailPage key={id} orderId={id} />
    </div>
  );
}