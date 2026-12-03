"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { adminApi } from "@/lib/api/adminClient";
import type { AdminChatItem } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatDialogTime } from "@/components/chat/time";
import { AdminChatThread } from "./AdminChatThread";

const DIALOGS_KEY = ["admin", "chats"];

/** Раздел «Переписка» кабинета продавца: список диалогов и окно ответа (F13) */
export function AdminChatsPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Открытые за сессию диалоги: гасим их непрочитанные сразу (GET их обнуляет)
  const [openedIds, setOpenedIds] = useState<ReadonlySet<string>>(new Set());

  const dialogsQuery = useQuery({
    queryKey: DIALOGS_KEY,
    queryFn: async () => {
      // Раздел кабинета: только токен продавца, как у остальных /admin ручек
      const { data } = await adminApi.get<AdminChatItem[]>("/admin/chats");
      return [...data];
    },
  });

  // Непрочитанные сверху, затем по времени последнего сообщения
  const dialogs = useMemo(
    () =>
      [...(dialogsQuery.data ?? [])].sort((a, b) => {
        if (a.unreadCount !== b.unreadCount) return b.unreadCount - a.unreadCount;
        return (b.lastMessageAt ?? "").localeCompare(a.lastMessageAt ?? "");
      }),
    [dialogsQuery.data],
  );

  const selectedDialog =
    dialogs.find((dialog) => dialog.dialogId === selectedId) ?? null;

  const markRead = useCallback((dialogId: string) => {
    setOpenedIds((current) => {
      if (current.has(dialogId)) return current;
      const next = new Set(current);
      next.add(dialogId);
      return next;
    });
  }, []);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button
          variant="outline"
          size="sm"
          loading={dialogsQuery.isFetching}
          onClick={() => dialogsQuery.refetch()}
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Обновить
        </Button>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(300px,380px)_1fr] lg:items-start">
        <Card
          className={cn(
            "flex max-h-[70vh] min-h-[420px] flex-col overflow-hidden p-0",
            selectedId && "hidden lg:flex",
          )}
        >
          <div className="border-b border-cream-200 px-4 py-3 text-sm font-medium text-espresso">
            Диалоги ({dialogs.length})
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {dialogsQuery.isPending ? (
              <div className="grid gap-3 p-4">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : dialogsQuery.isError ? (
              <EmptyState
                className="m-4 border-none"
                title="Не удалось загрузить диалоги"
                description="Проверьте соединение и попробуйте снова."
                action={
                  <Button variant="outline" onClick={() => dialogsQuery.refetch()}>
                    Повторить
                  </Button>
                }
              />
            ) : dialogs.length === 0 ? (
              <EmptyState
                className="m-4 border-none"
                title="Обращений пока нет"
                description="Диалоги появятся здесь, когда покупатели нажмут «Задать вопрос» на странице торта."
              />
            ) : (
              dialogs.map((dialog) => {
                const unread = openedIds.has(dialog.dialogId)
                  ? 0
                  : dialog.unreadCount;
                const active = dialog.dialogId === selectedId;
                return (
                  <button
                    key={dialog.dialogId}
                    type="button"
                    onClick={() => setSelectedId(dialog.dialogId)}
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "block w-full border-b border-cream-100 px-4 py-3 text-left transition-colors",
                      unread > 0
                        ? "bg-blush-100 hover:bg-blush-200"
                        : "hover:bg-cream-100",
                      active && "ring-2 ring-inset ring-gold-500",
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "truncate text-sm",
                          unread > 0 ? "font-semibold text-blush-700" : "text-espresso",
                        )}
                      >
                        {dialog.customerEmail}
                      </span>
                      {unread > 0 ? (
                        <Badge
                          tone="pink"
                          aria-label={`Непрочитанных сообщений: ${unread}`}
                        >
                          {unread}
                        </Badge>
                      ) : null}
                    </span>
                    <span className="mt-1 flex items-center justify-between gap-2 text-xs text-muted">
                      <span className="truncate">{dialog.customerName || "Без имени"}</span>
                      <span className="whitespace-nowrap">
                        {formatDialogTime(dialog.lastMessageAt)}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </Card>

        <div className={cn("min-h-0", !selectedDialog && "hidden lg:block")}>
          {selectedDialog ? (
            <AdminChatThread
              key={selectedDialog.dialogId}
              dialog={selectedDialog}
              onRead={markRead}
              onBack={() => setSelectedId(null)}
            />
          ) : (
            <EmptyState
              title="Выберите диалог"
              description="Откройте диалог слева, чтобы прочитать переписку и ответить покупателю."
            />
          )}
        </div>
      </div>
    </div>
  );
}
