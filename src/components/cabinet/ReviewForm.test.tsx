import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { server } from "../../../test/mswServer";
import { ReviewForm } from "./ReviewForm";
import { api } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth";
import { renderWithProviders } from "../../../test/utils";

/** Форма отзыва о выполненной заявке: оценка, текст и отправка */

describe("ReviewForm", () => {
  beforeEach(async () => {
    // Токен покупателя берём у мока по коду на email — его же ждёт POST /reviews
    const { data } = await api.post<{
      accessToken: string;
      customer: { id: string; email: string; name: string | null; phone: string | null };
    }>("/auth/customer/verify-code", { email: "anna@example.com", code: "123456" });
    useAuthStore.setState({ token: data.accessToken, customer: data.customer });
  });

  it("без оценки и текста показывает ошибки обоих полей", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ReviewForm orderId="o-1001" />);

    await user.click(screen.getByRole("button", { name: "Отправить отзыв" }));

    expect(await screen.findByText("Поставьте оценку")).toBeInTheDocument();
    expect(screen.getByText("Напишите пару слов о торте")).toBeInTheDocument();
    // Форма остаётся на месте — отправки не произошло
    expect(screen.getByLabelText(/Впечатления о торте/)).toBeInTheDocument();
  });

  it("оценка отмечается в группе, а счётчик считает символы текста", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ReviewForm orderId="o-1001" />);

    await user.click(screen.getByRole("radio", { name: "4 из 5" }));
    expect(screen.getByRole("radio", { name: "4 из 5" })).toHaveAttribute(
      "aria-checked",
      "true",
    );

    await user.type(screen.getByLabelText(/Впечатления о торте/), "Ок");
    expect(screen.getByText("2/2000")).toBeInTheDocument();
  });

  it("успешная отправка показывает отзыв на проверке и зовёт onSubmitted", async () => {
    const user = userEvent.setup();
    const onSubmitted = vi.fn();
    renderWithProviders(<ReviewForm orderId="o-1001" onSubmitted={onSubmitted} />);

    await user.click(screen.getByRole("radio", { name: "5 из 5" }));
    await user.type(screen.getByLabelText(/Впечатления о торте/), "Вкусно и красиво");
    await user.click(screen.getByRole("button", { name: "Отправить отзыв" }));

    // Форма заменяется отправленным отзывом со статусом модерации
    expect(await screen.findByText(/Ваш отзыв отправлен на проверку/)).toBeInTheDocument();
    expect(screen.getByText("Вкусно и красиво")).toBeInTheDocument();
    expect(screen.queryByLabelText(/Впечатления о торте/)).toBeNull();
    expect(onSubmitted).toHaveBeenCalledTimes(1);
  });

  it("ошибка отправки показывается тостом, форма остаётся", async () => {
    server.use(
      http.post("/api/v1/reviews", () =>
        HttpResponse.json({ statusCode: 400, message: "review rejected" }, { status: 400 }),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<ReviewForm orderId="o-1001" />);

    await user.click(screen.getByRole("radio", { name: "3 из 5" }));
    await user.type(screen.getByLabelText(/Впечатления о торте/), "Так себе");
    await user.click(screen.getByRole("button", { name: "Отправить отзыв" }));

    expect(await screen.findByText(/review rejected/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Впечатления о торте/)).toBeInTheDocument();
  });
});