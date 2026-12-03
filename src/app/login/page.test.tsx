import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { server } from "../../../test/mswServer";
import LoginPage from "./page";
import { useAuthStore } from "@/store/auth";
import {
  routerReplace,
  setSearchParams,
} from "../../../test/nextNavigation";
import { renderWithProviders } from "../../../test/utils";

/** Вход покупателя: запрос кода на email, проверка кода и токен в store */

describe("вход покупателя", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, customer: null });
    routerReplace.mockClear();
  });

  it("проверяет формат email перед запросом кода", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    await user.type(screen.getByLabelText(/^Email/), "не-email");
    await user.click(screen.getByRole("button", { name: "Получить код" }));

    expect(await screen.findByText("Некорректный email")).toBeInTheDocument();
    // Шаг с кодом не открылся
    expect(screen.queryByLabelText(/^Код из письма/)).toBeNull();
  });

  it("ведёт от request-code к verify-code и складывает токен в store", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    await user.type(screen.getByLabelText(/^Email/), "anna@example.com");
    await user.click(screen.getByRole("button", { name: "Получить код" }));

    // Шаг кода и уведомление о письме
    expect(await screen.findByLabelText(/^Код из письма/)).toBeInTheDocument();
    expect(screen.getByText(/Код отправлен на anna@example.com/)).toBeInTheDocument();

    // Код обязан быть из шести цифр
    await user.type(screen.getByLabelText(/^Код из письма/), "12");
    await user.click(screen.getByRole("button", { name: "Войти" }));
    expect(await screen.findByText("Код состоит из 6 цифр")).toBeInTheDocument();

    // Верный код — сессия в store и переход в кабинет
    await user.clear(screen.getByLabelText(/^Код из письма/));
    await user.type(screen.getByLabelText(/^Код из письма/), "123456");
    await user.click(screen.getByRole("button", { name: "Войти" }));

    await waitFor(() => expect(routerReplace).toHaveBeenCalledWith("/cabinet"));
    const state = useAuthStore.getState();
expect(state.token).toMatch(/^mock-customer-/);
expect(state.customer?.email).toBe("anna@example.com");
});

it("сообщает о неверном коде и не пускает в кабинет", async () => {
const user = userEvent.setup();
renderWithProviders(<LoginPage />);

await user.type(screen.getByLabelText(/^Email/), "anna@example.com");
await user.click(screen.getByRole("button", { name: "Получить код" }));
await screen.findByLabelText(/^Код из письма/);

// Мок отвечает 400 на код не из шести цифр — эмулируем это серверной ошибкой
await user.type(screen.getByLabelText(/^Код из письма/), "abcdef");
await user.click(screen.getByRole("button", { name: "Войти" }));
expect(await screen.findByText("Код состоит из 6 цифр")).toBeInTheDocument();

expect(useAuthStore.getState().token).toBeNull();
expect(routerReplace).not.toHaveBeenCalled();
});
});

describe("вход покупателя ошибки и переходы", () => {
  it("ошибка запроса кода показывается под формой", async () => {
    server.use(
      http.post("/api/v1/auth/customer/request-code", () =>
        HttpResponse.json({ message: "mail unavailable" }, { status: 500 }),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    await user.type(screen.getByLabelText(/^Email/), "anna@example.com");
    await user.click(screen.getByRole("button", { name: "Получить код" }));

    expect(await screen.findByText(/mail unavailable/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Код из письма/)).toBeNull();
  });

  it("ошибка проверки кода показывается под формой", async () => {
    server.use(
      http.post("/api/v1/auth/customer/verify-code", () =>
        HttpResponse.json({ message: "code expired" }, { status: 400 }),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    await user.type(screen.getByLabelText(/^Email/), "anna@example.com");
    await user.click(screen.getByRole("button", { name: "Получить код" }));
    await user.type(await screen.findByLabelText(/^Код из письма/), "123456");
    await user.click(screen.getByRole("button", { name: "Войти" }));

expect(await screen.findByText(/code expired/)).toBeInTheDocument();
expect(useAuthStore.getState().token).toBeNull();
});

  it("возвращает на запрошенную страницу из next", async () => {
    setSearchParams({ next: "/cabinet/orders" });
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    await user.type(screen.getByLabelText(/^Email/), "anna@example.com");
    await user.click(screen.getByRole("button", { name: "Получить код" }));
    await user.type(await screen.findByLabelText(/^Код из письма/), "123456");
    await user.click(screen.getByRole("button", { name: "Войти" }));

await waitFor(() =>
expect(routerReplace).toHaveBeenCalledWith("/cabinet/orders"),
);
});

  it("уже вошедшего покупателя уводит в кабинет", async () => {
    useAuthStore.setState({
      token: "mock-customer-1",
      customer: { id: "c1", email: "anna@example.com" },
});
renderWithProviders(<LoginPage />);

await waitFor(() =>
expect(routerReplace).toHaveBeenCalledWith("/cabinet"),
);
});

  it("внешний адрес в next не используется", async () => {
    setSearchParams({ next: "https://evil.example.com" });
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    await user.type(screen.getByLabelText(/^Email/), "anna@example.com");
    await user.click(screen.getByRole("button", { name: "Получить код" }));
    await user.type(await screen.findByLabelText(/^Код из письма/), "123456");
    await user.click(screen.getByRole("button", { name: "Войти" }));

await waitFor(() => expect(routerReplace).toHaveBeenCalledWith("/cabinet"));
expect(routerReplace).not.toHaveBeenCalledWith("https://evil.example.com");
});

  it("кнопка «Изменить email» возвращает к первому шагу", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    await user.type(screen.getByLabelText(/^Email/), "anna@example.com");
    await user.click(screen.getByRole("button", { name: "Получить код" }));
    expect(await screen.findByText(/Код отправлен на/)).toBeInTheDocument();

await user.click(screen.getByRole("button", { name: "Изменить email" }));
expect(await screen.findByLabelText(/^Email/)).toBeInTheDocument();
expect(screen.queryByText(/Код отправлен на/)).toBeNull();
});


});

describe("вход покупателя редирект уже вошедшего", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, customer: null });
    routerReplace.mockClear();
  });

  it("вошедшего покупателя с next уводит на запрошенную страницу", async () => {
    setSearchParams({ next: "/cabinet/orders" });
    useAuthStore.setState({
      token: "mock-customer-1",
      customer: { id: "c-1", email: "anna@example.com" },
    });
    renderWithProviders(<LoginPage />);

    await waitFor(() =>
      expect(routerReplace).toHaveBeenCalledWith("/cabinet/orders"),
    );
  });

  it("вошедшего покупателя с внешним next уводит в кабинет", async () => {
    setSearchParams({ next: "https://evil.example.com" });
    useAuthStore.setState({
      token: "mock-customer-1",
      customer: { id: "c-1", email: "anna@example.com" },
    });
    renderWithProviders(<LoginPage />);

    await waitFor(() => expect(routerReplace).toHaveBeenCalledWith("/cabinet"));
    expect(routerReplace).not.toHaveBeenCalledWith("https://evil.example.com");
  });
});
