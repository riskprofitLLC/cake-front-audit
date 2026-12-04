import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { server } from "../../../test/mswServer";
import { CustomerCabinetPage } from "./CustomerCabinetPage";
import { api } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth";
import { routerPush, routerReplace } from "../../../test/nextNavigation";
import { renderWithProviders } from "../../../test/utils";

/** Кабинет покупателя: список заявок, пустое состояние, ошибки и выход */

async function signIn(): Promise<void> {
  // Токен покупателя берём у мока по коду на email — его же ждут ручки кабинета
  const { data } = await api.post<{
    accessToken: string;
    customer: { id: string; email: string; name: string | null; phone: string | null };
  }>("/auth/customer/verify-code", { email: "anna@example.com", code: "123456" });
  useAuthStore.setState({ token: data.accessToken, customer: data.customer });
}

describe("CustomerCabinetPage", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, customer: null });
    routerReplace.mockClear();
    routerPush.mockClear();
  });

  it("без сессии проверяет вход и уводит на страницу кода", async () => {
    renderWithProviders(<CustomerCabinetPage />);

    expect(screen.getByText("Проверяем вход…")).toBeInTheDocument();
    await waitFor(() =>
      expect(routerReplace).toHaveBeenCalledWith("/login?next=/cabinet"),
    );
  });

  it("показывает скелетоны, пока заявки грузятся", async () => {
    await signIn();
    const { container } = renderWithProviders(<CustomerCabinetPage />);

    // Запрос ещё не разрешился — вместо списка плейсхолдеры формы карточки
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
    await waitFor(() =>
      expect(screen.getByRole("heading", { level: 2, name: "Заявка №1001" })).toBeInTheDocument(),
    );
  });

  it("выводит заявки покупателя из фикстур мока", async () => {
    await signIn();
    renderWithProviders(<CustomerCabinetPage />);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Заявка №1001" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Заявка №1002" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Заявка №1003" })).toBeInTheDocument();
    // Email покупателя попадает в подзаголовок кабинета
    expect(screen.getByText(/anna@example.com/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Переписка с кондитерской/ })).toHaveAttribute(
      "href",
      "/chat",
    );
  });

  it("без email в профиле подзаголовок обходится без адреса", async () => {
    await signIn();
    useAuthStore.setState({
      token: useAuthStore.getState().token,
      customer: { id: "c-1", email: null as unknown as string },
    });
    renderWithProviders(<CustomerCabinetPage />);

    expect(
      await screen.findByText(/Заявки покупателя — статусы, суммы и состав/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/anna@example.com/)).toBeNull();
  });

  it("выход закрывает сессию и уводит на витрину", async () => {
    await signIn();
    const user = userEvent.setup();
    renderWithProviders(<CustomerCabinetPage />);

    await user.click(await screen.findByRole("button", { name: "Выйти" }));

    expect(useAuthStore.getState().token).toBeNull();
    expect(routerReplace).toHaveBeenCalledWith("/");
  });

  it("без заявок предлагает выбрать торт", async () => {
    server.use(
      http.get("/api/v1/orders/my", () => HttpResponse.json({ items: [], total: 0 })),
    );
    await signIn();
    const user = userEvent.setup();
    renderWithProviders(<CustomerCabinetPage />);

    expect(await screen.findByText("Заявок пока нет")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Выбрать торт" }));
    expect(routerPush).toHaveBeenCalledWith("/cakes");
  });

  it("ошибка загрузки даёт повторный запрос", async () => {
    let calls = 0;
    server.use(
      http.get("/api/v1/orders/my", () => {
        calls += 1;
        return new HttpResponse(null, { status: 500 });
      }),
    );
    await signIn();
    const user = userEvent.setup();
    renderWithProviders(<CustomerCabinetPage />);

    expect(await screen.findByText("Не удалось загрузить заявки")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Повторить" }));
    await waitFor(() => expect(calls).toBeGreaterThan(1));
  });

  it("на 401 закрывает сессию и уводит на вход", async () => {
    server.use(
      http.get("/api/v1/orders/my", () =>
        HttpResponse.json({ statusCode: 401, message: "Unauthorized" }, { status: 401 }),
      ),
    );
    await signIn();
    renderWithProviders(<CustomerCabinetPage />);

    await waitFor(() => expect(useAuthStore.getState().token).toBeNull());
    expect(routerReplace).toHaveBeenCalledWith("/login?next=/cabinet");
  });
});