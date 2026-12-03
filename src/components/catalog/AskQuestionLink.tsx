"use client";

import { AskQuestionButton } from "@/components/chat/AskQuestionButton";

/**
 * Кнопка «Задать вопрос» на карточке торта: вошедший покупатель попадает
 * сразу в переписку, гость — на вход по коду на email (F13).
 */
export function AskQuestionLink() {
  return <AskQuestionButton />;
}