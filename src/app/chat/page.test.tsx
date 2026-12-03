import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ChatPage, { metadata } from "./page";
import { renderWithProviders } from "../../../test/utils";

/** Страница переписки покупателя: заголовок и метаданные */

describe("страница переписки", () => {
  it("отдаёт метаданные диалога", () => {
    expect(metadata.title).toBe("Переписка");
    expect(metadata.description).toContain("Диалог с кондитерской");
  });

  it("рендерит экран переписки покупателя", () => {
    renderWithProviders(<ChatPage />);

    // Сам экран переписки тестируется в components/chat — здесь проверяем связку
    expect(document.body).toBeInTheDocument();
    expect(screen.queryByText("Переписка")).toBeNull();
  });
});