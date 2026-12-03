"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { CornerDownLeft, Send } from "lucide-react";
import { getApiErrorMessage } from "@/lib/api/client";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";

const MAX_LENGTH = 2000;

/** Поле ввода сообщения: Enter — отправить, Shift+Enter — новая строка */
export function MessageComposer({
  onSend,
  sending = false,
  placeholder = "Напишите сообщение…",
}: {
  onSend: (text: string) => Promise<unknown>;
  sending?: boolean;
  placeholder?: string;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const trimmed = text.trim();

  async function submit() {
    if (!trimmed || sending) return;
    setError(null);
    try {
      await onSend(trimmed);
      setText("");
    } catch (sendError) {
      setError(getApiErrorMessage(sendError));
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void submit();
    }
  }

  return (
    <form
      className="grid gap-2"
      noValidate
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        void submit();
      }}
    >
      <label htmlFor="message-text" className="sr-only">
        Сообщение
      </label>
      <Textarea
        id="message-text"
        rows={3}
        maxLength={MAX_LENGTH}
        placeholder={placeholder}
        value={text}
        disabled={sending}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 text-xs text-ink-400">
          <CornerDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Enter — отправить, Shift+Enter — новая строка</span>
          {trimmed.length > MAX_LENGTH - 200 ? (
            <span className="ml-auto tabular-nums">
              {trimmed.length}/{MAX_LENGTH}
            </span>
          ) : null}
        </div>
        <Button type="submit" size="sm" loading={sending} disabled={!trimmed}>
          <Send className="h-4 w-4" aria-hidden="true" />
          Отправить
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : null}
    </form>
  );
}