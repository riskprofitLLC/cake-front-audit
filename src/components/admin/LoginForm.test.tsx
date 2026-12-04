import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { LoginForm } from "./LoginForm";
import { useSellerAuthStore } from "@/store/sellerAuth";
import { server } from "../../../test/mswServer";
import { routerReplace } from "../../../test/nextNavigation";
import { renderWithProviders } from "../../../test/utils";

/** Вход продавца: только пароль, токен в persist-сторе кабинета */

describe("LoginForm продавца", () => {
  beforeEach(() => {
    useSellerAuthStore.setState({ token: null, user: null });
    routerReplace.mockClear();
  });

  it("требует пароль", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginForm />);

    await user.click(screen.getByRole("button", { name: "Войти" }));
    expect(await screen.findByText("Введите пароль")).toBeInTheDocument();
  });

  it("уходит на бэк с логином seller и введённым паролем", async () => {
    let body: unknown;
    server.use(
      http.post("/api/v1/auth/login", async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          accessToken: "mock-seller-1",
          user: { id: "u1", name: "Продавец", role: "SELLER" },
        });
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<LoginForm />);

    await user.type(screen.getByLabelText(/^Пароль/), "secret");
    await user.click(screen.getByRole("button", { name: "Войти" }));

    // Контракт входа не меняем — логин подставляется константой
    await waitFor(() =>
      expect(body).toEqual({ login: "seller", password: "secret" }),
    );
  });

  it("складывает токен в store и ведёт в кабинет", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginForm />);

    await user.type(screen.getByLabelText(/^Пароль/), "secret");
    await user.click(screen.getByRole("button", { name: "Войти" }));

    await waitFor(() => expect(routerReplace).toHaveBeenCalledWith("/admin"));
    const state = useSellerAuthStore.getState();
expect(state.token).toMatch(/^mock-seller-/);
expect(state.user?.role).toBe("SELLER");
});

it("показывает ошибку при неверном пароле", async () => {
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

await user.type(screen.getByLabelText(/^Пароль/), "wrong");
await user.click(screen.getByRole("button", { name: "Войти" }));

expect(await screen.findByText("Неверный пароль")).toBeInTheDocument();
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

    await user.type(screen.getByLabelText(/^Пароль/), "secret");
    await user.click(screen.getByRole("button", { name: "Войти" }));

    expect(
      await screen.findByText("Не удалось войти. Попробуйте ещё раз."),
    ).toBeInTheDocument();
    expect(useSellerAuthStore.getState().token).toBeNull();
  });
});
