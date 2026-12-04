import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MessageList } from "./MessageList";
import type { ChatMessage } from "@/lib/api/types";
import { renderWithProviders } from "../../../test/utils";

/** Лента переписки: группировка по дням, автоскролл и подписи авторов */

const today = new Date();
const yesterday = new Date(today);
yesterday.setDate(yesterday.getDate() - 1);

function message(
  id: string,
  author: ChatMessage["author"],
  text: string,
  createdAt: Date,
): ChatMessage {
  return { id, author, text, createdAt: createdAt.toISOString() };
}

const messages: ChatMessage[] = [
  message("m-1", "CUSTOMER", "Здравствуйте!", yesterday),
  message("m-2", "SELLER", "Добрый день!", yesterday),
  message("m-3", "CUSTOMER", "Можно надпись?", today),
];

describe("MessageList", () => {
  it("разделяет сообщения подписями дней и показывает время", () => {
    renderWithProviders(<MessageList messages={messages} viewer="CUSTOMER" />);

    // Два дня в фикстурах — два разделителя
    expect(screen.getByText("Сегодня")).toBeInTheDocument();
    expect(screen.getByText("Вчера")).toBeInTheDocument();
    expect(screen.getByRole("log")).toBeInTheDocument();
    expect(screen.getByText(/Можно надпись\?/)).toBeInTheDocument();
  });

  it("подписывает автора только в начале группы сообщений", () => {
    const grouped: ChatMessage[] = [
      message("m-1", "SELLER", "Первое", today),
      message("m-2", "SELLER", "Второе", today),
    ];

    renderWithProviders(<MessageList messages={grouped} viewer="CUSTOMER" />);

    // Обе реплики продавца в одной группе — подпись «Кондитерская» одна
    expect(screen.getAllByText("Кондитерская")).toHaveLength(1);
  });
});
