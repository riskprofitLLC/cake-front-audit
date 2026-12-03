import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

/** Форма входа до гиддратации стора: сессию продавца не показываем */

describe("LoginForm до гиддратации", () => {
  it("сохранённая сессия не считается действующей", async () => {
    // Persist-стор ещё не восстановился из localStorage — hydrated остаётся false
    vi.doMock("@/hooks/useHydrated", () => ({
      useHydrated: () => false,
    }));
    vi.resetModules();
    try {
      // Стор берём из того же импорта — иначе состояние ляжет на другой инстанс
      const { useSellerAuth, useSellerAuthStore } = await import("@/store/sellerAuth");
      useSellerAuthStore.setState({
        token: "mock-seller-1",
        user: { id: "u1", name: "Продавец", role: "SELLER" },
      });
      const { result } = renderHook(() => useSellerAuth());

      // До гиддратации отдаём пустую сессию — иначе кабинет мигнёт данными
      expect(result.current.token).toBeNull();
      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
      // Мок держит hydrated в false — иначе токен прошёл бы сквозь хук
      expect(result.current.hydrated).toBe(false);
    } finally {
      vi.doUnmock("@/hooks/useHydrated");
      vi.resetModules();
    }
  });
});
