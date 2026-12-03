"use client";

import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/Button";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";

/**
 * Сигнатура props (контракт с треком FE-CATALOG-CART, вставка одной строкой):
 *   label?: string — подпись кнопки, по умолчанию «Задать вопрос»
 *   nextPath?: string — куда вернуть покупателя после входа, по умолчанию текущий URL
 *   остальные props — как у ui/Button (variant, size, fullWidth, className)
 * Поведение по F13: не вошёл → редирект на /login?next=…; вошёл → /chat
 * (диалог привязан к аккаунту, отдельный dialogId не нужен).
 */
export interface AskQuestionButtonProps
  extends Omit<ButtonProps, "onClick" | "loading" | "children"> {
  label?: string;
  nextPath?: string;
}

export function AskQuestionButton({
  label = "Задать вопрос",
  nextPath,
  ...props
}: AskQuestionButtonProps) {
  const router = useRouter();
  const { isAuthenticated, hydrated } = useCustomerAuth();

  function handleClick() {
    if (!hydrated) return;
    if (!isAuthenticated) {
      const back =
        nextPath ??
        (typeof window !== "undefined"
          ? window.location.pathname + window.location.search
          : "/");
      router.push(`/login?next=${encodeURIComponent(back)}`);
      return;
    }
    router.push("/chat");
  }

  return (
    <Button
      type="button"
      {...props}
      variant={props.variant ?? "outline"}
      loading={!hydrated}
      onClick={handleClick}
    >
      <MessageCircle className="h-4 w-4" aria-hidden="true" />
      {label}
    </Button>
  );
}