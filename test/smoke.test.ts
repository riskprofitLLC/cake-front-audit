import { describe, expect, it } from "vitest";
import { publicGet } from "@/lib/api/http";
import { api } from "@/lib/api/client";
import { adminApi } from "@/lib/api/adminClient";

describe("мок-слой MSW", () => {
  it("перехватывает fetch витрины", async () => {
    const categories = await publicGet<{ slug: string }[]>("/categories");
    expect(categories.length).toBeGreaterThan(0);
  });

  it("перехватывает axios покупателя", async () => {
    const { data } = await api.get<{ items: unknown[]; total: number }>("/products");
    expect(data.total).toBeGreaterThan(0);
  });

  it("перехватывает axios кабинета", async () => {
    const { data } = await adminApi.get<{ items: unknown[]; total: number }>(
      "/admin/orders",
    );
    expect(data.items.length).toBeGreaterThan(0);
  });
});