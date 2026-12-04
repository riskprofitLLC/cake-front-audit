import { describe, expect, it, vi } from "vitest";

// Флаг гидтратации переключаем внутри тестов — сам хук читает его из мока
const hydration = { value: true };
vi.mock("./useHydrated", () => ({
  useHydrated: () => hydration.value,
}));
import { renderHook } from "@testing-library/react";
import { useCustomerAuth } from "./useCustomerAuth";
import { useAuthStore } from "@/store/auth";

/** Сессия покупателя: до гидратации отдаём пустую сессию, после — из стора */

describe("useCustomerAuth", () => {
  it("до гидратации не выдаёт сессию", () => {
    useAuthStore.setState({
      token: "token-1",
      customer: { id: "c1", email: "anna@example.com" },
    });
    // Серверный слепок useHydrated — false: разметка сервера и клиента совпадает
    hydration.value = false;

    const { result } = renderHook(() => useCustomerAuth());

    expect(result.current.token).toBeNull();
    expect(result.current.customer).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.hydrated).toBe(false);
  });

  it("после гидратации отдаёт токен и покупателя", () => {
    hydration.value = true;
    useAuthStore.setState({
      token: "token-1",
      customer: { id: "c1", email: "anna@example.com" },
    });

    const { result } = renderHook(() => useCustomerAuth());

    expect(result.current.token).toBe("token-1");
    expect(result.current.customer).toEqual({
      id: "c1",
      email: "anna@example.com",
    });
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.hydrated).toBe(true);
  });

  it("без токена не считается авторизованным", () => {
    hydration.value = true;
    useAuthStore.setState({ token: null, customer: null });

    const { result } = renderHook(() => useCustomerAuth());
    expect(result.current.isAuthenticated).toBe(false);
  });
});
