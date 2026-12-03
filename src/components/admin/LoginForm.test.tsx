import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { LoginForm } from "./LoginForm";
import { useSellerAuthStore } from "@/store/sellerAuth";
import { server } from "../../../test/mswServer";
import { routerReplace } from "../../../test/nextNavigation";
import { renderWithProviders } from "../../../test/utils";

/** Вход продавца: логин и пароль, токен в persist-сторе кабинета */

describe("LoginForm продавца", () => {
  beforeEach(() => {
    useSellerAuthStore.setState({ token: null, user: null });
    routerReplace.mockClear();
  });

  it("требует логин и пароль", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginForm />);

    await user.click(screen.getByRole("button", { name: "Войти" }));
    expect(await screen.findByText("Укажите логин")).toBeInTheDocument();
    expect(screen.getByText("Введите пароль")).toBeInTheDocument();
  });

  it("складывает токен в store и ведёт в кабинет", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginForm />);

    await user.type(screen.getByLabelText(/^Логин/), "seller");
    await user.type(screen.getByLabelText(/^Пароль/), "secret");
    await user.click(screen.getByRole("button", { name: "Войти" }));

    await waitFor(() => expect(routerReplace).toHaveBeenCalledWith("/admin"));
    const state = useSellerAuthStore.getState();
expect(state.token).toMatch(/^mock-seller-/);
expect(state.user?.role).toBe("SELLER");
});

it("показывает ошибку при неверной паре логина и пароля", async () => {
server.use(
http.post("/api/v1/auth/login", () =>
HttpResponse.json(
{ statusCode: 401, message: "Invalid credentials", error: "Unauthorized" },
{ status: 401 },
),
),
);
const user = userEvent.setup();
renderWithProviders(<LoginForm />);

await user.type(screen.getByLabelText(/^Логин/), "seller");
await user.type(screen.getByLabelText(/^Пароль/), "wrong");
await user.click(screen.getByRole("button", { name: "Войти" }));

expect(await screen.findByText("Неверный логин или пароль")).toBeInTheDocument();
expect(useSellerAuthStore.getState().token).toBeNull();
expect(routerReplace).not.toHaveBeenCalled();
});
});

describe("LoginForm продавца ошибки сервера", () => {
  it("на сбой сервера предлагает попробовать снова", async () => {
    server.use(
      http.post("/api/v1/auth/login", () =>
        HttpResponse.json({ statusCode: 500 }, { status: 500 }),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<LoginForm />);

    await user.type(screen.getByLabelText(/^Логин/), "seller");
    await user.type(screen.getByLabelText(/^Пароль/), "secret");
    await user.click(screen.getByRole("button", { name: "Войти" }));

    expect(
      await screen.findByText("Не удалось войти. Попробуйте ещё раз."),
    ).toBeInTheDocument();
    expect(useSellerAuthStore.getState().token).toBeNull();
  });
});
