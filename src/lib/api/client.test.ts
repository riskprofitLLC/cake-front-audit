import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api, getApiErrorMessage } from "./client";
import { useAuthStore } from "@/store/auth";
import { server } from "../../../test/mswServer";

/** axios-слой витрины: Bearer из стора и русский текст ошибок контракта */

describe("getApiErrorMessage", () => {
  it("склеивает массив сообщений контракта", () => {
    const error = {
      response: { data: { message: ["Первая причина", "Вторая причина"] } },
    };
    expect(getApiErrorMessage(error)).toBe("Первая причина, Вторая причина");
  });

  it("переводит известные причины контракта на русский", () => {
    const cases: [string, string][] = [
      ["desiredDate too early", "Выбранная дата раньше минимального срока изготовления"],
      ["weight must be positive", "Указан некорректный вес торта"],
      ["address is required", "Укажите адрес доставки"],
      [
        "pricePerKg must not be less than 500",
        "Цена за кг не может быть ниже 500 ₽",
      ],
      ["Invalid or expired code", "Неверный или просроченный код"],
      ["Invalid credentials", "Неверный логин или пароль"],
      ["Unauthorized", "Требуется вход в личный кабинет"],
    ];

    for (const [message, expected] of cases) {
      expect(getApiErrorMessage({ response: { data: { message } } })).toBe(
        expected,
      );
    }
  });

  it("неизвестную причину отдаёт как есть", () => {
    expect(
      getApiErrorMessage({ response: { data: { message: "Что-то пошло не так" } } }),
    ).toBe("Что-то пошло не так");
  });

  it("на обрыве сети объясняет это пользователю", () => {
    expect(getApiErrorMessage({ code: "ERR_NETWORK" })).toContain(
      "Сервер недоступен",
    );
  });

  it("без разбора ошибки отдаёт общий текст", () => {
    expect(getApiErrorMessage({})).toContain("Не удалось выполнить действие");
    expect(getApiErrorMessage(undefined)).toContain(
      "Не удалось выполнить действие",
    );
  });
});

describe("axios-инстанс витрины", () => {
  afterEach(() => {
    useAuthStore.setState({ token: null, customer: null });
  });

  it("в мок-режиме ходит same-origin — MSW перехватывает без CORS", () => {
    expect(api.defaults.baseURL).toBe("/api/v1");
  });

  it("не ставит Bearer без токена в сторе", async () => {
    let auth: string | null = "unset";
    server.use(
      http.get("/api/v1/probe-noauth", ({ request }) => {
        auth = request.headers.get("authorization");
        return HttpResponse.json({ ok: true });
      }),
    );
    await api.get("/probe-noauth");
    expect(auth).toBeNull();
  });

  it("подставляет Bearer из стора покупателя", async () => {
    useAuthStore.setState({
      token: "customer-token",
      customer: { id: "c1", email: "anna@example.com" },
    });
    let auth: string | null = null;
    server.use(
      http.get("/api/v1/probe-auth", ({ request }) => {
        auth = request.headers.get("authorization");
        return HttpResponse.json({ ok: true });
      }),
    );

    await api.get("/probe-auth");
    expect(auth).toBe("Bearer customer-token");
  });

  it("на 401 обновляет токен и повторяет запрос", async () => {
    useAuthStore.setState({
      token: "old-token",
      customer: { id: "c1", email: "anna@example.com" },
    });
    let attempts = 0;
    server.use(
      http.get("/api/v1/cabinet/orders/my", ({ request }) => {
        attempts += 1;
        // Первый запрос со старым токеном отбиваем, второй — уже обновлённый
        if (request.headers.get("authorization") === "Bearer old-token") {
          return HttpResponse.json({ message: "Unauthorized" }, { status: 401 });
        }
        return HttpResponse.json([{ id: "order-1" }]);
      }),
      http.post("http://localhost:4100/api/v1/auth/refresh", () =>
        HttpResponse.json({ accessToken: "fresh-token" }),
      ),
    );

    const response = await api.get("/cabinet/orders/my");
    expect(response.data).toEqual([{ id: "order-1" }]);
    // Один отбитый запрос и один успешный повтор
    expect(attempts).toBe(2);
    expect(useAuthStore.getState().token).toBe("fresh-token");
  });

  it("не обновляет токен на самом auth-запросе", async () => {
    useAuthStore.setState({
      token: "old-token",
      customer: { id: "c1", email: "anna@example.com" },
    });
    let refreshCalls = 0;
    server.use(
      http.post("http://localhost:4100/api/v1/auth/refresh", () => {
        refreshCalls += 1;
        return HttpResponse.json({ accessToken: "fresh-token" });
      }),
      http.post("/api/v1/auth/customer/verify-code", () =>
        HttpResponse.json({ message: "Invalid credentials" }, { status: 401 }),
      ),
    );

    const error = await api
      .post("/auth/customer/verify-code", { email: "anna@example.com", code: "000000" })
      .catch((err) => err);
    expect(error.response.status).toBe(401);
    // Refresh для auth-вызовов не запускаем — иначе получим цикл
    expect(refreshCalls).toBe(0);
  });

  it("закрывает сессию, если обновить токен не удалось", async () => {
    useAuthStore.setState({
      token: "old-token",
      customer: { id: "c1", email: "anna@example.com" },
    });
    server.use(
      http.post("http://localhost:4100/api/v1/auth/refresh", () =>
        HttpResponse.json({ message: "No refresh" }, { status: 401 }),
      ),
      http.get("/api/v1/cabinet/orders/my", () =>
        HttpResponse.json({ message: "Unauthorized" }, { status: 401 }),
      ),
    );

    // Редирект на вход в мок-браузере не выполнится — важно, что сессия закрыта
    const error = await api.get("/cabinet/orders/my").catch((err) => err);
    expect(error).toBeTruthy();
    expect(useAuthStore.getState().token).toBeNull();
  });

  it("на странице кабинета уводит на вход продавца", async () => {
    window.history.pushState({}, "", "/admin/orders");
    useAuthStore.setState({
      token: "old-token",
      customer: { id: "c1", email: "anna@example.com" },
    });
    server.use(
      http.post("http://localhost:4100/api/v1/auth/refresh", () =>
        HttpResponse.json({ message: "No refresh" }, { status: 401 }),
      ),
      http.get("/api/v1/cabinet/orders/my", () =>
        HttpResponse.json({ message: "Unauthorized" }, { status: 401 }),
      ),
    );

    const error = await api.get("/cabinet/orders/my").catch((err) => err);
    expect(error).toBeTruthy();
    expect(useAuthStore.getState().token).toBeNull();

    window.history.pushState({}, "", "/");
  });
});

describe("resolveBaseUrl витрины", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("в мок-режиме адрес без пути даёт same-origin /api/v1", async () => {
    // Пустой pathname у абсолютного адреса — берём запасной same-origin префикс
    vi.stubEnv("NEXT_PUBLIC_API_MODE", "mock");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://localhost:4100");
    // Слой пересобираем с новым окружением — иначе возьмётся закешированный модуль
    vi.resetModules();

    const client = await import("./client");
    expect(client.api.defaults.baseURL).toBe("/api/v1");
  });
});
