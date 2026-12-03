import type { Metadata } from "next";
import { AdminReviewsPage } from "@/components/admin/reviews/AdminReviewsPage";

export const metadata: Metadata = {
  title: "Отзывы",
  description:
    "Модерация отзывов покупателей: одобренные отзывы публикуются на страницах тортов.",
};

/** Модерация отзывов кабинета продавца (этап F15) */
export default function AdminReviewsRoute() {
  return <AdminReviewsPage />;
}
