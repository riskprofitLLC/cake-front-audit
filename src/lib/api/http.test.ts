import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cabinetGet, cabinetPost, publicGet, publicPost, seoGet } from "./http";
import { useAuthStore } from "@/store/auth";
import { server } from "../../../test/mswServer";

/** Fetch-слой витрины: параметры запроса, тело, ошибки и авторизация кабинета */

// Ошибку слоя ловим типизированно: форма ответа контракта в response.data
async function catchError(promise: Promise<unknown>) {
  try {
    await promise;
    return null;
  } catch (error) {
    return error as { message: string; response?: { status: number; data: unknown } };
  }
}

describe("http публичные запросы", () => {
  it("склеивает путь с параметрами, пропуская пустые значения", async () => {
    const requests: string[] = [];
    server.use(
      http.get("/api/v1/probe", ({ request }) => {
        requests.push(request.url);
        return HttpResponse.json({ ok: true });
      }),
    );

    await publicGet("/probe", {
      page: 2,
      q: "медовик",
      skipEmpty: "",
      skipUndefined: undefined,
      flag: true,
    });

    const url = new URL(requests[0]);
    expect(url.pathname).toBe("/api/v1/probe");
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.get("q")).toBe("медовик");
    expect(url.searchParams.get("flag")).toBe("true");
    // Пустые и неопределённые значения не попадают в строку запроса
    expect(url.searchParams.has("skipEmpty")).toBe(false);
    expect(url.searchParams.has("skipUndefined")).toBe(false);
  });

  it("отдаёт тело POST и разбирает ответ", async () => {
    let body: unknown = null;
    server.use(
      http.post("/api/v1/probe", async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ created: true });
      }),
    );

    await expect(publicPost("/probe", { title: "Торт" })).resolves.toEqual({
      created: true,
    });
    expect(body).toEqual({ title: "Торт" });
  });

  it("на ошибке отдаёт HttpError с телом контракта", async () => {
    server.use(
      http.get("/api/v1/probe", () =>
        HttpResponse.json(
          { statusCode: 422, message: ["Телефон в формате +7…"] },
          { status: 422 },
        ),
      ),
    );

    const error = await catchError(publicGet("/probe"));
    expect(error?.message).toContain("422");
    expect(error?.response).toEqual({
      status: 422,
      data: { statusCode: 422, message: ["Телефон в формате +7…"] },
    });
  });

  it("нечисловое тело ошибки превращает в null", async () => {
    server.use(
      http.get("/api/v1/probe", () =>
        new HttpResponse("<html>ошибка</html>", {
          status: 500,
          headers: { "Content-Type": "text/html" },
        }),
      ),
    );

    const error = await catchError(publicGet("/probe"));
    expect(error?.response?.data).toBeNull();
  });

  it("на 204 не разбирает тело", async () => {
    server.use(
      http.get("/api/v1/probe", () => new HttpResponse(null, { status: 204 })),
    );

    await expect(publicGet("/probe")).resolves.toBeUndefined();
  });

  it("seoGet работает тем же слоем", async () => {
    server.use(
      http.get("/api/v1/seo-probe", () => HttpResponse.json({ seo: true })),
    );
    await expect(seoGet("/seo-probe")).resolves.toEqual({ seo: true });
  });
});

describe("http кабинет покупателя", () => {
  afterEach(() => {
    useAuthStore.setState({ token: null, customer: null });
  });

  it("добавляет Bearer из стора и отдаёт статус с данными", async () => {
    useAuthStore.setState({
      token: "token-123",
      customer: { id: "c1", email: "anna@example.com" },
    });
    let auth: string | null = null;
    server.use(
      http.get("/api/v1/cabinet/orders/my", ({ request }) => {
        auth = request.headers.get("authorization");
        return HttpResponse.json([{ id: "order-1" }]);
      }),
    );

    const response = await cabinetGet<{ id: string }[]>("/cabinet/orders/my");
    expect(response.status).toBe(200);
    expect(response.data).toEqual([{ id: "order-1" }]);
    expect(auth).toBe("Bearer token-123");
  });

  it("без токена не шлёт заголовок авторизации", async () => {
    let auth: string | null = "unset";
    server.use(
      http.get("/api/v1/cabinet/orders/my", ({ request }) => {
        auth = request.headers.get("authorization");
        return HttpResponse.json([]);
      }),
    );

    await cabinetGet("/cabinet/orders/my");
    expect(auth).toBeNull();
  });

  it("POST кабинета шлёт тело и обрабатывает ошибку контракта", async () => {
    let body: unknown = null;
    server.use(
      http.post("/api/v1/cabinet/reviews", async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(
          { statusCode: 400, message: "Отзыв уже оставлен" },
          { status: 400 },
        );
      }),
    );

    const error = await catchError(
      cabinetPost("/cabinet/reviews", { rating: 5, text: "Вкусно" }),
    );
    expect(body).toEqual({ rating: 5, text: "Вкусно" });
    expect(error?.response?.status).toBe(400);
  });

  it("на 204 кабинет отдаёт статус без данных", async () => {
    server.use(
      http.post("/api/v1/cabinet/probe", () => new HttpResponse(null, { status: 204 })),
    );

    const response = await cabinetPost("/cabinet/probe");
    expect(response.status).toBe(204);
    expect(response.data).toBeUndefined();
  });
});

// Слой поднимается на сервере SEO-маршрутов и в мок-режиме с адресом без пути —
// там, где window нет или путь абсолютного адреса пуст.
describe("resolveBaseUrl fetch-слоя", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("в мок-режиме адрес без пути даёт same-origin /api/v1", async () => {
    // Пустой pathname у абсолютного адреса — берём запасной same-origin префикс
    vi.stubEnv("NEXT_PUBLIC_API_MODE", "mock");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://localhost:4100");

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true }),
    });
    vi.stubGlobal("fetch", fetchMock);
    // Слой пересобираем с новым окружением — иначе возьмётся закешированный модуль
    vi.resetModules();

    const httpLayer = await import("./http");
    await httpLayer.publicGet("/probe-nopath");

    expect(String(fetchMock.mock.calls[0][0])).toContain("/api/v1/probe-nopath");
  });

  it("без window собирает адрес от локального origin", async () => {
    // Серверные SEO-маршруты: window нет, origin подставляем запасной
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ server: true }),
    });
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("window", undefined);

    try {
      await expect(publicGet("/probe-server")).resolves.toEqual({ server: true });
      expect(String(fetchMock.mock.calls[0][0])).toContain("/api/v1/probe-server");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
