import type { Metadata } from "next";
import { AdminChatsPage as AdminChatsScreen } from "@/components/admin/chat/AdminChatsPage";

export const metadata: Metadata = {
  title: "Переписка",
  description: "Диалоги с покупателями: список обращений и ответы продавца.",
};

export default function AdminChatsRoute() {
  return <AdminChatsScreen />;
}
