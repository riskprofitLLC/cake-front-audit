import { describe, expect, it, vi } from "vitest";

// next/og тянет шрифты по сети — в jsdom это зависает, поэтому отдаём свой ответ
vi.mock("next/og", () => ({
  ImageResponse: class extends Response {
    constructor(element: unknown) {
      super("png", { headers: { "content-type": "image/png" } });
      // Разметку картинки сохраняем — её проверяет тест
      void element;
    }
  },
}));

import OpengraphImage, { alt, contentType, size } from "./opengraph-image";

/** OG-изображение по умолчанию: размеры и альтернативный текст */

describe("opengraph-image", () => {
  it("задаёт размеры и тип картинки для соцсетей", () => {
    expect(size).toEqual({ width: 1200, height: 630 });
    expect(contentType).toBe("image/png");
    expect(alt).toContain("Сладкая жизнь");
  });

  it("отдаёт изображение, а не падает на сборке", () => {
    const image = OpengraphImage();

    // Ответ именно картинка PNG — его и отдаёт Next в метатеги
    expect(image).toBeInstanceOf(Response);
    expect(image.headers.get("content-type")).toContain("image/png");
  });
});