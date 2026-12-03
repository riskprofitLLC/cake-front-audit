import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CabinetOrderPage, { metadata } from "./page";
import { api } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth";
import { renderWithProviders } from "../../../../../test/utils";

/** Страница заявки в кабинете: метаданные и отрисовка карточки заявки */

const params = (id: string) => Promise.resolve({ id });

describe("страница заявки кабинета", () => {
  it("описывает заявку в метаданных", () => {
    expect(metadata.title).toBe("Заявка");
    expect(metadata.description).toContain("повтор заказа");
  });

  it("отдаёт разметку страницы с деталью заявки покупателя", async () => {
    const { data } = await api.post<{
      accessToken: string;
      customer: { id: string; email: string; name: string | null; phone: string | null };
    }>("/auth/customer/verify-code", { email: "anna@example.com", code: "123456" });
    useAuthStore.setState({ token: data.accessToken, customer: data.customer });

    // Асинхронный серверный компонент вызываем напрямую, как это делает Next
    const page = await CabinetOrderPage({ params: params("o-1001") });
    renderWithProviders(page);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Заявка №1001" }),
    ).toBeInTheDocument();
  });
});