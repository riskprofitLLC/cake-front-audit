import type { Metadata } from "next";
import { CustomerCabinetPage } from "@/components/cabinet/CustomerCabinetPage";

export const metadata: Metadata = {
  title: "Личный кабинет",
  description:
    "Ваши заявки на торты: статусы, состав, суммы и фото готового торта. " +
    "Отмена заявки, повтор заказа и отзыв о выполненной заявке.",
};

/** Кабинет покупателя (этап F15) */
export default function CabinetPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10">
      <CustomerCabinetPage />
    </div>
  );
}