import { useEffect, useRef } from "react";
import type { ChatMessage, MessageAuthor } from "@/lib/api/types";
import { cn } from "@/lib/utils/cn";
import { formatMessageTime } from "./time";

/** Лента сообщений диалога: свои справа, собеседник слева */
export function MessageList({
  messages,
  viewer = "CUSTOMER",
}: {
  messages: ChatMessage[];
  viewer?: MessageAuthor;
}) {
  const endRef = useRef<HTMLDivElement>(null);

  // Новое сообщение — сразу в область видимости
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto p-4">
      {messages.map((message) => {
        const own = message.author === viewer;
        return (
          <div
            key={message.id}
            className={cn("flex", own ? "justify-end" : "justify-start")}
          >
            <div
              className={cn(
                "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-sm",
                own
                  ? "rounded-br-md bg-blush-500 text-white"
                  : "rounded-bl-md border border-cream-200 bg-cream-100 text-ink-900",
              )}
            >
              {!own ? (
                <p className="mb-0.5 text-xs font-medium text-ink-500">
                  {viewer === "CUSTOMER" ? "Кондитерская" : "Покупатель"}
                </p>
              ) : null}
              <p className="whitespace-pre-wrap break-words">{message.text}</p>
              <time
                dateTime={message.createdAt}
                className={cn(
                  "mt-1 block text-right text-xs",
                  own ? "text-blush-100" : "text-ink-400",
                )}
              >
                {formatMessageTime(message.createdAt)}
              </time>
            </div>
          </div>
        );
      })}
      <div ref={endRef} aria-hidden="true" />
    </div>
  );
}