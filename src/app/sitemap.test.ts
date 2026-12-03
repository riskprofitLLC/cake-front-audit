import { describe, expect, it, vi } from "vitest";

// Живой режим без запущенного бэкенда: главный сценарий сборки
vi.mock("@/lib/api/env", () => ({
  API_MODE: "live",
  IS_MOCK: false,
  API_BASE_URL: "http://localhost:4100/api/v1",
}));

vi.mock("@/lib/api/http", () => ({
  seoGet: vi.fn(),
}));

/** Карта сайта в живом режиме: недоступный бэкенд не ломает сборку */
describe("sitemap при недоступном бэкенде", () => {
  it("отдаёт только статические разделы и не бросает ошибку", async () => {
    const http = await import("@/lib/api/http");
    vi.mocked(http.seoGet).mockRejectedValue(new Error("connect ECONNREFUSED"));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const sitemap = (await import("./sitemap")).default;
    const entries = await sitemap();

    expect(entries.map((entry) => entry.url)).toEqual([
      "http://localhost:5273/",
      "http://localhost:5273/cakes",
    ]);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("добавляет категории и товары из API", async () => {
    const http = await import("@/lib/api/http");
    vi.mocked(http.seoGet).mockImplementation((path: string) =>
      path === "/categories"
        ? Promise.resolve([{ id: "c1", slug: "torty", title: "Торты" }])
        : Promise.resolve({ items: [{ slug: "medovik" }], total: 1 }),
    );

    const sitemap = (await import("./sitemap")).default;
    const entries = await sitemap();

    expect(
      entries.some((entry) => entry.url.includes("/cakes?categorySlug=torty")),
    ).toBe(true);
    expect(entries.some((entry) => entry.url.endsWith("/cakes/medovik"))).toBe(
      true,
    );
  });
});
