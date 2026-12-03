import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { server } from "../../../../test/mswServer";
import { AdminChatThread } from "./AdminChatThread";
import type { AdminChatItem } from "@/lib/api/types";
import { renderWithProviders } from "../../../../test/utils";

/** Кабинет продавца: окно диалога и ответ покупателю */

const dialog: AdminChatItem = {
  dialogId: "d-1",
  customerEmail: "anna@example.com",
  customerName: "Анна",
  lastMessageAt: "2026-12-01T19:25:00.000Z",
  unreadCount: 1,
};

describe("AdminChatThread", () => {
  it("показывает переписку и отправляет ответ продавца", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminChatThread dialog={dialog} />);

    // История диалога из фикстур мока
    expect(await screen.findByText(/Можно сделать надпись/)).toBeInTheDocument();
    expect(screen.getByText("anna@example.com")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Сообщение"), "Да, любой цвет из каталога.");
    await user.click(screen.getByRole("button", { name: "Отправить" }));

    // Ответ продавца появляется в ленте
    expect(
      await screen.findByText("Да, любой цвет из каталога."),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect((screen.getByLabelText("Сообщение") as HTMLTextAreaElement).value).toBe(""),
    );
  });

  it("сообщает о прочитанности диалога после загрузки переписки", async () => {
    const read: string[] = [];
    renderWithProviders(
      <AdminChatThread dialog={dialog} onRead={(id) => read.push(id)} />,
    );
    await waitFor(() => expect(read).toEqual(["d-1"]));
  });
});

const BASE = "/api/v1";

describe("AdminChatThread состояния", () => {
  it("показывает ошибку загрузки и повторяет запрос", async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      http.get(`${BASE}/admin/chats/:dialogId/messages`, () => {
        calls += 1;
        return new HttpResponse(null, { status: 500 });
      }),
    );

    renderWithProviders(<AdminChatThread dialog={dialog} />);
    expect(await screen.findByText("Не удалось загрузить переписку")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Повторить" }));
    await waitFor(() => expect(calls).toBeGreaterThan(1));
  });

  it("без сообщений предлагает написать первым", async () => {
    server.use(
      http.get(`${BASE}/admin/chats/:dialogId/messages`, () => HttpResponse.json([])),
    );

    renderWithProviders(<AdminChatThread dialog={dialog} />);
    expect(await screen.findByText("Сообщений пока нет")).toBeInTheDocument();
  });

  it("без имени покупателя показывает заглушку и уходит назад по кнопке", async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    renderWithProviders(
      <AdminChatThread dialog={{ ...dialog, customerName: null }} onBack={onBack} />,
    );

    expect(await screen.findByText("Без имени")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Назад" }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
