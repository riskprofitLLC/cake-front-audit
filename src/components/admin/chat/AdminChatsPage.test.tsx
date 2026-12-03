import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "../../../../test/mswServer";
import type { AdminChatItem } from "@/lib/api/types";
import { AdminChatsPage } from "./AdminChatsPage";
import { renderWithProviders } from "../../../../test/utils";

/** Раздел «Переписка» кабинета: список диалогов со счётчиком непрочитанных */

const BASE = "/api/v1";

describe("AdminChatsPage", () => {
  it("показывает диалоги с непрочитанными и открывает выбранный", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminChatsPage />);

    // Диалог из фикстур мока с одним непрочитанным сообщением
    expect(await screen.findByText("anna@example.com")).toBeInTheDocument();
    expect(screen.getByLabelText("Непрочитанных сообщений: 1")).toBeInTheDocument();
    expect(screen.getByText("Диалоги (1)")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /anna@example.com/ }));

    // Открылась переписка диалога
    await waitFor(() =>
      expect(screen.getByText(/Можно сделать надпись/)).toBeInTheDocument(),
    );
  });

  it("без диалогов предлагает пустое состояние", async () => {
    server.use(http.get(`${BASE}/admin/chats`, () => HttpResponse.json([])));
    renderWithProviders(<AdminChatsPage />);

    await waitFor(() =>
      expect(screen.getByText("Обращений пока нет")).toBeInTheDocument(),
    );
  });
});


const second: AdminChatItem = {
  dialogId: "d-2",
  customerEmail: "petya@example.com",
  customerName: null,
  lastMessageAt: "2026-12-02T10:00:00.000Z",
  unreadCount: 3,
};

describe("AdminChatsPage состояния списка", () => {
  it("сортирует диалоги по непрочитанным, затем по времени", async () => {
    server.use(
      http.get(`${BASE}/admin/chats`, () =>
        HttpResponse.json([
          {
            dialogId: "d-1",
            customerEmail: "anna@example.com",
            customerName: "Анна",
            lastMessageAt: "2026-12-01T19:25:00.000Z",
            unreadCount: 1,
          },
          second,
        ]),
      ),
    );

    renderWithProviders(<AdminChatsPage />);
    const emails = await screen.findAllByText(/example\.com/);
    // У Пети три непрочитанных — его диалог выше, хотя он написал позже
    expect(emails[0]).toHaveTextContent("petya@example.com");
    // Без имени показываем заглушку
    expect(screen.getByText("Без имени")).toBeInTheDocument();
  });

  it("показывает ошибку загрузки и повторяет запрос", async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      http.get(`${BASE}/admin/chats`, () => {
        calls += 1;
        return new HttpResponse(null, { status: 500 });
      }),
    );

    renderWithProviders(<AdminChatsPage />);
    expect(await screen.findByText("Не удалось загрузить диалоги")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Повторить" }));
    await waitFor(() => expect(calls).toBeGreaterThan(1));
  });

  it("без диалогов предлагает пустое состояние", async () => {
    server.use(http.get(`${BASE}/admin/chats`, () => HttpResponse.json([])));

    renderWithProviders(<AdminChatsPage />);
    expect(await screen.findByText("Обращений пока нет")).toBeInTheDocument();
  });

  it("обновляет список и возвращается из диалога кнопкой «Назад»", async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      http.get(`${BASE}/admin/chats`, () => {
        calls += 1;
        return HttpResponse.json([
          {
            dialogId: "d-1",
            customerEmail: "anna@example.com",
            customerName: "Анна",
            lastMessageAt: "2026-12-01T19:25:00.000Z",
            unreadCount: 1,
          },
        ]);
      }),
    );

    renderWithProviders(<AdminChatsPage />);
    await user.click(await screen.findByRole("button", { name: /anna@example.com/ }));
    // Открытый диалог считается прочитанным — бейдж непрочитанных исчезает
    await waitFor(() =>
      expect(screen.queryByLabelText(/Непрочитанных сообщений/)).toBeNull(),
    );

    // Повторный клик по открытому диалогу ничего не ломает
    await user.click(screen.getByRole("button", { name: /anna@example.com/ }));
    expect(screen.queryByLabelText(/Непрочитанных сообщений/)).toBeNull();

    await user.click(screen.getByRole("button", { name: "Обновить" }));
    await waitFor(() => expect(calls).toBeGreaterThan(1));

    // «Назад» возвращает к списку с заглушкой выбора
    await user.click(screen.getByRole("button", { name: "Назад" }));
    expect(await screen.findByText("Выберите диалог")).toBeInTheDocument();
  });
});

describe("AdminChatsPage сортировка диалогов", () => {
  it("при равных непрочитанных сравнивает время последнего сообщения", async () => {
    server.use(
      http.get(`${BASE}/admin/chats`, () =>
        HttpResponse.json([
          // Диалог без даты идёт первым — сравнивать придётся с дачным вторым
          {
            dialogId: "d-2",
            customerEmail: "petya@example.com",
            customerName: null,
            lastMessageAt: null,
            unreadCount: 1,
          },
          {
            dialogId: "d-1",
            customerEmail: "anna@example.com",
            customerName: "Анна",
            lastMessageAt: "2026-12-01T19:25:00.000Z",
            unreadCount: 1,
          },
        ]),
      ),
    );

    renderWithProviders(<AdminChatsPage />);
    const emails = await screen.findAllByText(/example\.com/);
    // У Анны дата сообщения есть, у Пети её нет — Анна оказывается выше
    expect(emails[0]).toHaveTextContent("anna@example.com");
  });
});

describe("AdminChatsPage повторное открытие", () => {
  it("возврат к уже прочитанному диалогу не сбрасывает отметку", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(`${BASE}/admin/chats`, () =>
        HttpResponse.json([
          {
            dialogId: "d-1",
            customerEmail: "anna@example.com",
            customerName: "Анна",
            lastMessageAt: "2026-12-01T19:25:00.000Z",
            unreadCount: 1,
          },
          second,
        ]),
      ),
    );

    const annaRow = () =>
      screen.getByRole("button", { name: /anna@example.com/ }) as HTMLElement;

    renderWithProviders(<AdminChatsPage />);
    await user.click(await screen.findByRole("button", { name: /anna@example.com/ }));
    await waitFor(() =>
      expect(within(annaRow()).queryByLabelText(/Непрочитанных сообщений/)).toBeNull(),
    );

    // Открываем второй диалог и возвращаемся к первому — отметка уже стоит
    await user.click(screen.getByRole("button", { name: /petya@example.com/ }));
    await user.click(annaRow());
    expect(
      within(annaRow()).queryByLabelText(/Непрочитанных сообщений/),
    ).toBeNull();
  });
});

describe("AdminChatsPage сравнение дат", () => {
  it("сравнивает даты и когда второй диалог без неё", async () => {
    server.use(
      http.get(`${BASE}/admin/chats`, () =>
        HttpResponse.json([
          {
            dialogId: "d-1",
            customerEmail: "anna@example.com",
            customerName: "Анна",
            lastMessageAt: "2026-12-01T19:25:00.000Z",
            unreadCount: 1,
          },
          {
            dialogId: "d-2",
            customerEmail: "petya@example.com",
            customerName: null,
            lastMessageAt: null,
            unreadCount: 1,
          },
        ]),
      ),
    );

    renderWithProviders(<AdminChatsPage />);
    const emails = await screen.findAllByText(/example\.com/);
    // Даный диалог выше того, что без даты последнего сообщения
    expect(emails[0]).toHaveTextContent("anna@example.com");
  });
});
