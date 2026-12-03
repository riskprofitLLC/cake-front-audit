import { describe, expect, it } from "vitest";
import robots from "./robots";
import sitemap from "./sitemap";

/** SEO-маршруты: адреса остаются абсолютными без NEXT_PUBLIC_SITE_URL */

describe("sitemap и robots", () => {
  it("sitemap отдаёт только абсолютные адреса", async () => {
    const entries = await sitemap();

    expect(entries.length).toBeGreaterThan(2);
    for (const entry of entries) {
      expect(entry.url).toMatch(/^https?:\/\/[^/]+\//);
    }
    // Товары и категории каталога попадают в карту сайта
    expect(entries.some((entry) => entry.url.includes("/cakes/"))).toBe(true);
  });

  it("robots указывает абсолютный sitemap и хост разработки", () => {
    const data = robots();

    expect(data.sitemap).toMatch(/^https?:\/\/[^/]+\/sitemap\.xml$/);
    expect(data.host).toBe("localhost:5273");
  });
});
