import { afterEach, describe, expect, it, vi } from "vitest";

/** Базовый адрес сайта: из окружения или разработческий дефолт */

describe("site", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("без заданного адреса берёт разработческий", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    const site = await import("./site");
    expect(site.SITE_URL).toBe(site.DEV_SITE_URL);
  });

  it("заданный адрес чистит от лишних слешей", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://cake.example.com///");
    const site = await import("./site");
    expect(site.SITE_URL).toBe("https://cake.example.com");
  });

  it("абсолютный адрес добавляет ведущий слеш", async () => {
    const site = await import("./site");
    expect(site.absoluteUrl("/cakes")).toBe(`${site.SITE_URL}/cakes`);
    expect(site.absoluteUrl("cakes")).toBe(`${site.SITE_URL}/cakes`);
  });
});
