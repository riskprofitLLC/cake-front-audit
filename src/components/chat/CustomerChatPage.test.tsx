import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { server } from "../../../test/mswServer";
import { CustomerChatPage } from "./CustomerChatPage";
import { api } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth";
import { routerReplace } from "../../../test/nextNavigation";
import { renderWithProviders } from "../../../test/utils";

/** Переписка покупателя: история диалога и отправка сообщения */

const CUSTOMER_MESSAGE = /Можно сделать надпись/;

describe("CustomerChatPage", () => {
  beforeEach(async () => {
    // Токен берём у мока по коду на email — он же проверяется на запросах кабинета
    const { data } = await api.post<{
      accessToken: string;
      customer: { id: string; email: string; name: string | null; phone: string | null };
    }>("/auth/customer/verify-code", { email: "anna@example.com", code: "123456" });
    useAuthStore.setState({ token: data.accessToken, customer: data.customer });
    routerReplace.mockClear();
  });

  it("без входа уводит на страницу кода", async () => {
    useAuthStore.setState({ token: null, customer: null });
    renderWithProviders(<CustomerChatPage />);
    await waitFor(() =>
      expect(routerReplace).toHaveBeenCalledWith("/login?next=%2Fchat"),
    );
  });

  it("показывает историю переписки и отправляет сообщение покупателя", async () => {
    const user = userEvent.setup();
    renderWithProviders(<CustomerChatPage />);

    // История из фикстур мока
    expect(await screen.findByText(CUSTOMER_MESSAGE)).toBeInTheDocument();
    expect(screen.getByText(/Кондитерская/)).toBeInTheDocument();

    await user.type(screen.getByLabelText("Сообщение"), "А какая начинка есть?");
    await user.click(screen.getByRole("button", { name: "Отправить" }));

    // Отправленное сообщение появляется в ленте
    expect(await screen.findByText("А какая начинка есть?")).toBeInTheDocument();
    // Поле ввода очищено после успешной отправки
    await waitFor(() =>
      expect((screen.getByLabelText("Сообщение") as HTMLTextAreaElement).value).toBe(""),
    );
  });
});

describe("CustomerChatPage состояния", () => {
  beforeEach(async () => {
    const { data } = await api.post<{
      accessToken: string;
      customer: { id: string; email: string; name: string | null; phone: string | null };
    }>("/auth/customer/verify-code", { email: "anna@example.com", code: "123456" });
    useAuthStore.setState({ token: data.accessToken, customer: data.customer });
    routerReplace.mockClear();
  });

  it("показывает ошибку загрузки и повторяет запрос", async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      http.get("/api/v1/chats/my/messages", () => {
        calls += 1;
        return new HttpResponse(null, { status: 500 });
      }),
);

renderWithProviders(<CustomerChatPage />);
expect(
await screen.findByText("Не удалось загрузить переписку"),
).toBeInTheDocument();

await user.click(screen.getByRole("button", { name: "Повторить" }));
await waitFor(() => expect(calls).toBeGreaterThan(1));
});

  it("без сообщений предлагает написать первым", async () => {
    server.use(
      http.get("/api/v1/chats/my/messages", () => HttpResponse.json([])),
    );
    renderWithProviders(<CustomerChatPage />);

    expect(await screen.findByText("Сообщений пока нет")).toBeInTheDocument();
  });

  it("в подзаголовке показывает email покупателя", async () => {
    renderWithProviders(<CustomerChatPage />);

    expect(await screen.findByText(/anna@example.com/)).toBeInTheDocument();
  });
});

describe("CustomerChatPage без email в профиле", () => {
  it("подзаголовок обходится без адреса почты", async () => {
    useAuthStore.setState({
      token: "mock-customer",
      customer: { id: "c-1", email: null as unknown as string, name: null, phone: null },
    });
    renderWithProviders(<CustomerChatPage />);

    expect(
      await screen.findByText(/Один диалог на ваш аккаунт/),
    ).toBeInTheDocument();
  });
});
