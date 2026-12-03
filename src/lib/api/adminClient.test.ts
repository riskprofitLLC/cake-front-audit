import { http, HttpResponse } from "msw";
import type { AxiosAdapter } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";
import { adminApi, postForm } from "./adminClient";
import { useSellerAuthStore } from "@/store/sellerAuth";
import { server } from "../../../test/mswServer";

/** Слой кабинета продавца: токен продавца, обновление по 401 и мультипарт-загрузка */

describe("adminClient", () => {
  afterEach(() => {
    useSellerAuthStore.setState({ token: null, user: null });
  });

  it("в мок-режиме ходит same-origin", () => {
    expect(adminApi.defaults.baseURL).toBe("/api/v1");
  });

  it("подставляет Bearer продавца из стора", async () => {
    useSellerAuthStore.setState({
      token: "seller-token",
      user: { id: "u1", name: "Продавец", role: "SELLER" },
    });
    let auth: string | null = null;
    server.use(
      http.get("/api/v1/admin/probe", ({ request }) => {
        auth = request.headers.get("authorization");
        return HttpResponse.json({ ok: true });
      }),
    );
    await adminApi.get("/admin/probe");
    expect(auth).toBe("Bearer seller-token");
  });

  it("без токена не шлёт авторизацию", async () => {
    let auth: string | null = "unset";
    server.use(
      http.get("/api/v1/admin/probe-noauth", ({ request }) => {
        auth = request.headers.get("authorization");
        return HttpResponse.json({ ok: true });
      }),
    );

    await adminApi.get("/admin/probe-noauth");
    expect(auth).toBeNull();
  });

  it("на 401 обновляет токен продавца и повторяет запрос", async () => {
    useSellerAuthStore.setState({
      token: "old-seller",
      user: { id: "u1", name: "Продавец", role: "SELLER" },
    });
    let attempts = 0;
    server.use(
      http.get("/api/v1/admin/orders", ({ request }) => {
        attempts += 1;
        if (request.headers.get("authorization") === "Bearer old-seller") {
          return HttpResponse.json({ message: "Unauthorized" }, { status: 401 });
        }
        return HttpResponse.json([{ id: "order-1" }]);
      }),
      http.post("http://localhost:4100/api/v1/auth/refresh", () =>
        HttpResponse.json({ accessToken: "fresh-seller" }),
      ),
    );

    const response = await adminApi.get("/admin/orders");
    expect(response.data).toEqual([{ id: "order-1" }]);
    expect(attempts).toBe(2);
    expect(useSellerAuthStore.getState().token).toBe("fresh-seller");
  });

  it("не обновляет токен на самом auth-запросе", async () => {
    useSellerAuthStore.setState({
      token: "old-seller",
      user: { id: "u1", name: "Продавец", role: "SELLER" },
    });
    let refreshCalls = 0;
    server.use(
      http.post("http://localhost:4100/api/v1/auth/refresh", () => {
        refreshCalls += 1;
        return HttpResponse.json({ accessToken: "fresh-seller" });
      }),
      http.post("/api/v1/auth/login", () =>
        HttpResponse.json({ message: "Invalid credentials" }, { status: 401 }),
      ),
    );

    const error = await adminApi
      .post("/auth/login", { login: "seller", password: "wrong" })
      .catch((err) => err);
    expect(error.response.status).toBe(401);
    expect(refreshCalls).toBe(0);
  });

  it("закрывает сессию продавца, если обновить токен не удалось", async () => {
    useSellerAuthStore.setState({
      token: "old-seller",
      user: { id: "u1", name: "Продавец", role: "SELLER" },
    });
    server.use(
      http.post("http://localhost:4100/api/v1/auth/refresh", () =>
        HttpResponse.json({ message: "No refresh" }, { status: 401 }),
      ),
      http.get("/api/v1/admin/orders", () =>
        HttpResponse.json({ message: "Unauthorized" }, { status: 401 }),
      ),
    );

    const error = await adminApi.get("/admin/orders").catch((err) => err);
    expect(error).toBeTruthy();
    // Сессия продавца закрыта — дальше страница уведёт на вход
    expect(useSellerAuthStore.getState().token).toBeNull();
  });
});

describe("adminClient загрузка медиа", () => {
  afterEach(() => {
    useSellerAuthStore.setState({ token: null, user: null });
  });

  it("postForm шлёт файл с Bearer и отдаёт ответ", async () => {
    useSellerAuthStore.setState({
      token: "seller-token",
      user: { id: "u1", name: "Продавец", role: "SELLER" },
    });
    let auth: string | null = null;
    let contentType: string | null = null;
    server.use(
      http.post("/api/v1/admin/uploads", ({ request }) => {
        auth = request.headers.get("authorization");
        // Браузер сам проставляет boundary — наш Content-Type только сломал бы тело
        contentType = request.headers.get("content-type");
        return HttpResponse.json({ url: "/mock/upload.webp" });
      }),
    );

    const form = new FormData();
    form.append("file", new File(["binary"], "cake.webp", { type: "image/webp" }));

    await expect(postForm("/admin/uploads", form)).resolves.toEqual({
      url: "/mock/upload.webp",
    });
    expect(auth).toBe("Bearer seller-token");
    expect(contentType).toContain("multipart/form-data");
  });

  it("postForm на отказе отдаёт статус и тело контракта", async () => {
    server.use(
      http.post("/api/v1/admin/uploads", () =>
        HttpResponse.json(
          { statusCode: 413, message: "Файл слишком большой" },
          { status: 413 },
        ),
      ),
    );

    const form = new FormData();
    form.append("file", new File(["binary"], "huge.webp", { type: "image/webp" }));

    const error = (await postForm("/admin/uploads", form).catch(
      (err: unknown) => err,
    )) as { response: unknown };
    expect(error.response).toEqual({
      status: 413,
      data: { statusCode: 413, message: "Файл слишком большой" },
    });
  });

  it("без дефолтного адаптера отклоняет запрос ошибкой", async () => {
    // Адаптер резолвится на уровне модуля — подменяем его до повторного импорта
    const axios = await import("axios");
    const spy = vi
      .spyOn(axios.default, "getAdapter")
      .mockReturnValue(undefined as never);
    vi.resetModules();

    try {
      const fresh = await import("./adminClient");
      await expect(fresh.adminApi.get("/admin/probe")).rejects.toThrow(
        "no adapter",
      );
    } finally {
      spy.mockRestore();
      vi.resetModules();
    }
  });

  it("вне мок-режима отдаёт запрос дефолтному адаптеру", async () => {
    // Вне мок-режима ящик зовёт резолвленный адаптер напрямую
    const axios = await import("axios");
    const adapter = vi.fn((config: unknown) =>
      Promise.resolve({
        data: { ok: true },
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      }),
    );
    const spy = vi
      .spyOn(axios.default, "getAdapter")
      .mockReturnValue(adapter as unknown as AxiosAdapter);
    // Живой режим: ожидание MSW выключено, адаптер вызывается сразу
    vi.doMock("@/lib/api/env", () => ({
      IS_MOCK: false,
      API_BASE_URL: "http://localhost:4100/api/v1",
    }));
    vi.resetModules();

    try {
      const fresh = await import("./adminClient");
      const response = await fresh.adminApi.get("/admin/probe");
      expect(adapter).toHaveBeenCalledTimes(1);
      expect(response.data).toEqual({ ok: true });
    } finally {
      vi.doUnmock("@/lib/api/env");
      spy.mockRestore();
      vi.resetModules();
    }
  });

  it("на битом базовом адресе в мок-режиме берёт same-origin путь", async () => {
    // Мок-режим с невалидным API_BASE_URL — падаем в same-origin "/api/v1"
    vi.doMock("@/lib/api/env", () => ({
      IS_MOCK: true,
      API_BASE_URL: "not-a-url",
    }));
    vi.resetModules();

    try {
      const fresh = await import("./adminClient");
      expect(fresh.adminApi.defaults.baseURL).toBe("/api/v1");
    } finally {
      vi.doUnmock("@/lib/api/env");
      vi.resetModules();
    }
  });

  it("на корневом базовом адресе берёт путь /api/v1", async () => {
    // Путь базового адреса пустой — Same-origin fallback на /api/v1
    vi.doMock("@/lib/api/env", () => ({
      IS_MOCK: true,
      API_BASE_URL: "http://localhost:4100/",
    }));
    vi.resetModules();

    try {
      const fresh = await import("./adminClient");
      expect(fresh.adminApi.defaults.baseURL).toBe("/api/v1");
    } finally {
      vi.doUnmock("@/lib/api/env");
      vi.resetModules();
    }
  });

  it("вне браузера резолвит абсолютный адрес от localhost", async () => {
    // Воркер без окна: базовый адрес абсолютный, а путь к файлу — от localhost
    vi.stubGlobal("window", undefined);
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ url: "/mock/worker.webp" }),
      } as unknown as Response);
    vi.resetModules();

    try {
      const fresh = await import("./adminClient");
      expect(fresh.adminApi.defaults.baseURL).toBe(
        "http://localhost:4100/api/v1",
      );

      const form = new FormData();
      form.append("file", new File(["binary"], "worker.webp"));
      await expect(fresh.postForm("/admin/uploads", form)).resolves.toEqual({
        url: "/mock/worker.webp",
      });
      expect(fetchSpy.mock.calls[0][0]).toBe(
        "http://localhost:4100/api/v1/admin/uploads",
      );
    } finally {
      fetchSpy.mockRestore();
      vi.unstubAllGlobals();
      vi.resetModules();
    }
  });

  it("postForm без токена шлёт файл без авторизации", async () => {
    let auth: string | null = "unset";
    server.use(
      http.post("/api/v1/admin/uploads-noauth", ({ request }) => {
        auth = request.headers.get("authorization");
        return HttpResponse.json({ url: "/mock/anon.webp" });
      }),
    );

    const form = new FormData();
    form.append("file", new File(["binary"], "anon.webp", { type: "image/webp" }));

    await expect(postForm("/admin/uploads-noauth", form)).resolves.toEqual({
      url: "/mock/anon.webp",
    });
    expect(auth).toBeNull();
  });
});
