import type { Metadata } from "next";
import { CustomerChatPage } from "@/components/chat/CustomerChatPage";

export const metadata: Metadata = {
  title: "Переписка",
  description:
    "Диалог с кондитерской: вопросы по торту, надписи и доставке — ответы продавца в том же окне.",
};

export default function ChatPage() {
  return <CustomerChatPage />;
}