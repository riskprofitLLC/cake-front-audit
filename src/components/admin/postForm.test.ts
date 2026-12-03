import { afterEach, describe, expect, it, vi } from "vitest";
import { postForm } from "@/lib/api/adminClient";

/** Загрузка медиа: адрес должен быть абсолютным, как у единого fetch-слоя */

afterEach(() => {
  vi.restoreAllMocks();
});

describe("postForm", () => {
  it("шлёт мультипарт на абсолютный адрес API", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ url: "/mock/cake-1.svg" }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await postForm("/admin/uploads", new FormData());

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const url = String(fetchSpy.mock.calls[0][0]);
    // Относительный /api/v1/... не резолвится вне контекста документа
    expect(url).toBe(`${window.location.origin}/api/v1/admin/uploads`);
  });
});
