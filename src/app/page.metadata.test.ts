import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { metadata as homeMetadata } from "./page";

describe("metadata витрины", () => {
  it("не переопределяет OG-изображение на главной (баг №1)", () => {
    // SVG соцсети не поддерживают: картинку рисует app/opengraph-image.tsx
    expect(homeMetadata.openGraph?.images).toBeUndefined();
    expect(homeMetadata.metadataBase).toBeUndefined();
  });

  it("задаёт metadataBase в корневом layout, а не на страницах витрины", () => {
    // Базу абсолютных ссылок держим в одном месте: корневой layout
    const layout = readFileSync(
      join(process.cwd(), "src/app/layout.tsx"),
      "utf8",
    );
    const home = readFileSync(join(process.cwd(), "src/app/page.tsx"), "utf8");
    expect(layout).toContain("metadataBase");
    expect(home).not.toContain("metadataBase");
  });
});
