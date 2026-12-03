"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, UserRound } from "lucide-react";
import { adminApi } from "@/lib/api/adminClient";
import type { AdminChatItem, ChatMessage } from "@/lib/api/types";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { MessageComposer } from "@/components/chat/MessageComposer";
import { MessageList } from "@/components/chat/MessageList";

const DIALOGS_KEY = ["admin", "chats"];

/** Окно диалога в кабинете продавца: история и ответ покупателю */
export function AdminChatThread({
  dialog,
  onRead,
  onBack,
}: {
  dialog: AdminChatItem;
  onRead?: (dialogId: string) => void;
  onBack?: () => void;
}) {
  const queryClient = useQueryClient();

  // GET по контракту помечает сообщения покупателя прочитанными
  const messagesQuery = useQuery({
    queryKey: [...DIALOGS_KEY, dialog.dialogId, "messages"],
    queryFn: async () => {
      // Переписка кабинета продавца: запрос идёт с токеном продавца
      const { data } = await adminApi.get<ChatMessage[]>(
        `/admin/chats/${dialog.dialogId}/messages`,
      );
      return [...data];
    },
  });

  // Непрочитанные гасим только после фактической загрузки переписки
  useEffect(() => {
    if (messagesQuery.data) onRead?.(dialog.dialogId);
  }, [messagesQuery.data, dialog.dialogId, onRead]);

  const replyMutation = useMutation({
    mutationFn: async (text: string) => {
      const { data } = await adminApi.post<ChatMessage>(
        `/admin/chats/${dialog.dialogId}/messages`,
        { text },
      );
      return data;
    },
    // Инвалидация по префиксу затронет и список диалогов (счётчики непрочитанных)
    onSuccess: () => queryClient.invalidateQueries({ queryKey: DIALOGS_KEY }),
  });

  const messages = messagesQuery.data ?? [];

  return (
    <Card className="flex h-[70vh] min-h-[420px] flex-col overflow-hidden p-0">
      <div className="flex items-center justify-between gap-3 border-b border-cream-200 px-4 py-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-medium text-espresso">
            <UserRound className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <span className="truncate">{dialog.customerEmail}</span>
          </p>
          <p className="mt-0.5 truncate text-xs text-muted">
            {dialog.customerName || "Без имени"}
          </p>
        </div>
        {onBack ? (
          <Button variant="ghost" size="sm" className="lg:hidden" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Назад
          </Button>
        ) : null}
      </div>

      <div className="min-h-0 flex-1">
        {messagesQuery.isPending ? (
          <div className="grid gap-3 p-4">
            <Skeleton className="h-12 w-2/3" />
            <Skeleton className="h-16 w-1/2 justify-self-end" />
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
            description="Покупатель ещё не написал в этот диалог."
          />
        ) : (
          <MessageList messages={messages} viewer="SELLER" />
        )}
      </div>

      <div className="border-t border-cream-200 bg-cream-50 p-4">
        <MessageComposer
          onSend={(text) => replyMutation.mutateAsync(text)}
          sending={replyMutation.isPending}
          placeholder="Ответить покупателю…"
        />
      </div>
    </Card>
  );
}