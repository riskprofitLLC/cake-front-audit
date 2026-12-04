"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api/client";
import type { ChatMessage } from "@/lib/api/types";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { Button } from "@/components/ui/Button";
import { Card, CardDescription, CardTitle } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { MessageComposer } from "./MessageComposer";
import { MessageList } from "./MessageList";

const MESSAGES_KEY = ["chat", "my", "messages"];

/** Страница диалога покупателя: история сообщений и поле ввода (F13) */
export function CustomerChatPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated, hydrated, customer } = useCustomerAuth();

  // Диалог привязан к аккаунту: без входа уводим на /login и возвращаем сюда
  useEffect(() => {
    if (hydrated && !isAuthenticated) {
      router.replace(`/login?next=${encodeURIComponent("/chat")}`);
    }
  }, [hydrated, isAuthenticated, router]);

  const messagesQuery = useQuery({
    queryKey: MESSAGES_KEY,
    queryFn: async () => {
      const { data } = await api.get<ChatMessage[]>("/chats/my/messages");
      return [...data];
    },
    enabled: hydrated && isAuthenticated,
    refetchInterval: 15_000,
  });

  const sendMutation = useMutation({
    mutationFn: async (text: string) => {
      const { data } = await api.post<ChatMessage>("/chats/my/messages", { text });
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: MESSAGES_KEY }),
  });

  if (!hydrated || !isAuthenticated) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-12">
        <Card>
          <CardTitle>Переписка с кондитерской</CardTitle>
          <CardDescription>Открываем ваш диалог…</CardDescription>
        </Card>
      </div>
    );
  }

  const messages = messagesQuery.data ?? [];

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="font-serif text-h1">Переписка с кондитерской</h1>
      <p className="mt-2 text-sm text-ink-500">
        Один диалог на ваш аккаунт{customer?.email ? ` (${customer.email})` : ""} —
        вопросы по торту, надписи и доставке. Ответы продавца появятся здесь же.
      </p>

      <Card className="mt-6 flex h-[65vh] min-h-[420px] flex-col overflow-hidden p-0">
        <div className="min-h-0 flex-1">
          {messagesQuery.isPending ? (
            <div className="grid gap-3 p-4">
              <Skeleton className="mx-auto h-3 w-24" variant="text" />
              <Skeleton className="h-12 w-2/3" />
              <Skeleton className="h-16 w-1/2 justify-self-end" />
              <Skeleton className="h-12 w-2/3" />
            </div>
          ) : messagesQuery.isError ? (
            <EmptyState
              className="m-4 border-none"
              title="Не удалось загрузить переписку"
              description="Проверьте соединение и попробуйте снова."
              action={
                <Button variant="outline" onClick={() => messagesQuery.refetch()}>
                  Повторить
                </Button>
              }
            />
          ) : messages.length === 0 ? (
            <EmptyState
              className="m-4 border-none"
              title="Сообщений пока нет"
              description="Напишите первый вопрос — кондитерская ответит в этом же окне."
            />
          ) : (
            <MessageList messages={messages} viewer="CUSTOMER" />
          )}
        </div>

        <div className="border-t border-cream-200 bg-cream-50 p-4">
          <MessageComposer
            onSend={(text) => sendMutation.mutateAsync(text)}
            sending={sendMutation.isPending}
          />
        </div>
      </Card>
    </div>
  );
}