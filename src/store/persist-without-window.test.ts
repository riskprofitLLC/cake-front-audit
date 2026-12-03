// Persist-сторы создаются на импорте модуля: без window хранилище отключается.
// Сценарий проверяем через свежий импорт с заглушкой window.
import { describe, expect, it, vi } from "vitest";

async function freshImport<T>(path: string): Promise<T> {
  vi.stubGlobal("window", undefined);
  vi.resetModules();
  try {
    return (await import(/* @vite-ignore */ path)) as T;
  } finally {
    vi.unstubAllGlobals();
    vi.resetModules();
  }
}

describe("persist без window", () => {
  it("сессия покупателя живёт в памяти и умеет все действия", async () => {
    const auth = await freshImport<typeof import("./auth")>("./auth");

    auth.useAuthStore.getState().setToken("tok-1");
    expect(auth.useAuthStore.getState().token).toBe("tok-1");

    auth.useAuthStore.getState().setCustomer({
      id: "c1",
      email: "anna@example.com",
      name: "Аня",
    });
    expect(auth.useAuthStore.getState().customer?.email).toBe("anna@example.com");

    auth.useAuthStore.getState().logout();
    expect(auth.useAuthStore.getState()).toMatchObject({ token: null, customer: null });
  });

  it("сессия продавца живёт в памяти и умеет выход", async () => {
    const seller = await freshImport<typeof import("./sellerAuth")>("./sellerAuth");

    seller.useSellerAuthStore.getState().setSession("tok-2", {
      id: "u1",
      name: "Продавец",
      role: "SELLER",
    });
    expect(seller.useSellerAuthStore.getState().token).toBe("tok-2");

    seller.useSellerAuthStore.getState().logout();
    expect(seller.useSellerAuthStore.getState()).toMatchObject({ token: null, user: null });
  });

  it("корзина без хранилища считает и чистится", async () => {
    const cart = await freshImport<typeof import("./cart")>("./cart");

    cart.useCartStore.getState().addItem({
      productId: "p1",
      slug: "medovik",
      title: "Медовик",
      pricePerKg: "2000.00",
      weightKg: 2,
    });
    expect(cart.cartCakesTotal(cart.useCartStore.getState().items)).toBe(4000);

    cart.useCartStore.getState().clear();
    expect(cart.useCartStore.getState().items).toHaveLength(0);
  });
});
