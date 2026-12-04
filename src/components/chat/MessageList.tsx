"use client";

import { useEffect, useRef } from "react";
import type { ChatMessage, MessageAuthor } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { formatDayLabel, formatMessageTime, messageDay } from "./time";

/** Лента сообщений диалога: свои справа, собеседник слева */
export function MessageList({
  messages,
  viewer = "CUSTOMER",
}: {
  messages: ChatMessage[];
  viewer?: MessageAuthor;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // Автоскролл только внутри ленты: scrollIntoView уводил бы и всю страницу
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    container.scrollTop = container.scrollHeight;
  }, [messages.length]);

  return (
    <div
      ref={scrollRef}
      className="flex h-full flex-col gap-3 overflow-y-auto p-4"
      role="log"
      aria-live="polite"
      aria-label="Сообщения диалога"
    >
      {messages.map((message, index) => {
        const own = message.author === viewer;
        const previous = messages[index - 1];
        // Новый день или смена автора — начинаем визуальную группу
        const newDay = !previous || messageDay(previous.createdAt) !== messageDay(message.createdAt);
        const newAuthor = !previous || previous.author !== message.author;

        return (
          <div key={message.id} className={cn("grid", newDay ? "gap-3" : "gap-1")}>
            {newDay ? (
              <div className="flex items-center gap-3" role="separator">
                <span className="bg-line h-px flex-1" aria-hidden="true" />
                <span className="text-muted text-[11px] font-medium">
                  {formatDayLabel(message.createdAt)}
                </span>
                <span className="bg-line h-px flex-1" aria-hidden="true" />
              </div>
            ) : null}

            <div className={cn("flex", own ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-sm",
                  own
                    ? "bg-blush-500 rounded-br-md text-white"
                    : "rounded-bl-md border border-cream-200 bg-cream-100 text-espresso",
                )}
              >
                {!own && newAuthor ? (
                  <p className="text-muted mb-0.5 text-xs font-medium">
                    {viewer === "CUSTOMER" ? "Кондитерская" : "Покупатель"}
                  </p>
                ) : null}
                <p className="whitespace-pre-wrap break-words">{message.text}</p>
                <time
                  dateTime={message.createdAt}
                  className={cn(
                    "mt-1 block text-right text-[11px] tabular-nums",
                    own ? "text-blush-100" : "text-muted",
                  )}
                >
                  {formatMessageTime(message.createdAt)}
                </time>
              </div>
            </div>
          </div>
        );
      })}
      <div ref={endRef} aria-hidden="true" />
    </div>
  );
}
