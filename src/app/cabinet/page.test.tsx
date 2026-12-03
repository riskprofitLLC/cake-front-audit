import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CabinetPage, { metadata } from "./page";
import { api } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth";
import { renderWithProviders } from "../../../test/utils";

/** Страница кабинета покупателя: метаданные и отрисовка списка заявок */

describe("страница кабинета", () => {
  it("описывает кабинет в метаданных", () => {
    expect(metadata.title).toBe("Личный кабинет");
    expect(metadata.description).toContain("Отмена заявки");
  });

  it("без сессии показывает проверку входа внутри страницы", () => {
    useAuthStore.setState({ token: null, customer: null });
    renderWithProviders(<CabinetPage />);

    expect(screen.getByText("Проверяем вход…")).toBeInTheDocument();
  });

  it("с сессией отдаёт кабинет с заголовком страницы", async () => {
    const { data } = await api.post<{
      accessToken: string;
      customer: { id: string; email: string; name: string | null; phone: string | null };
    }>("/auth/customer/verify-code", { email: "anna@example.com", code: "123456" });
    useAuthStore.setState({ token: data.accessToken, customer: data.customer });
    renderWithProviders(<CabinetPage />);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Личный кабинет" }),
    ).toBeInTheDocument();
  });
});