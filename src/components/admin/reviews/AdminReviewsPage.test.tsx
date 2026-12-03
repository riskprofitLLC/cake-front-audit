import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "../../../../test/mswServer";
import { renderWithProviders } from "../../../../test/utils";
import type { AdminReviewItem } from "@/lib/api/types";
import { AdminReviewsPage } from "./AdminReviewsPage";
import { ReviewModerationRow } from "./ReviewModerationRow";

/** Модерация отзывов кабинета: вкладки, пустые состояния и решение продавца */

const BASE = "/api/v1";

const pending: AdminReviewItem = {
  id: "rev-2",
  orderId: "o-1004",
  rating: 4,
  text: "Чизкейк понравился, но хотелось бы больше ягод.",
  status: "PENDING",
  customerEmail: "petya@example.com",
  productTitle: "Чизкейк Нью-Йорк",
  createdAt: "2026-11-24T09:30:00.000Z",
};

describe("AdminReviewsPage", () => {
  it("показывает отзыв на проверке и одобряет его", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminReviewsPage />);

    expect(await screen.findByText(pending.text)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Одобрить" }));

    // После одобрения отзыв уходит из вкладки «На проверке»
    await waitFor(() =>
      expect(screen.queryByText(pending.text)).not.toBeInTheDocument(),
    );
    expect(screen.getByText("Нет отзывов на проверке")).toBeInTheDocument();
  });

  it("показывает ошибку загрузки и повторяет запрос по кнопке", async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      http.get(`${BASE}/admin/reviews`, () => {
        calls += 1;
        return new HttpResponse(null, { status: 500 });
      }),
    );

    renderWithProviders(<AdminReviewsPage />);
    expect(await screen.findByText("Не удалось загрузить отзывы")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Повторить" }));
    await waitFor(() => expect(calls).toBeGreaterThan(1));
  });

  it("на вкладках одобренных и отклонённых показывает свои пустые состояния", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(`${BASE}/admin/reviews`, () =>
        HttpResponse.json({ items: [], total: 0 }),
      ),
    );

    renderWithProviders(<AdminReviewsPage />);
    expect(await screen.findByText("Нет отзывов на проверке")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Одобренные" }));
    expect(await screen.findByText("Одобренных отзывов пока нет")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Отклонённые" }));
    expect(
      await screen.findByText("Отклонённых отзывов пока нет"),
    ).toBeInTheDocument();
  });

  it("обновляет список по кнопке «Обновить»", async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      http.get(`${BASE}/admin/reviews`, () => {
        calls += 1;
        return HttpResponse.json({ items: [pending], total: 1 });
      }),
    );

    renderWithProviders(<AdminReviewsPage />);
    expect(await screen.findByText(pending.text)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Обновить" }));
    await waitFor(() => expect(calls).toBeGreaterThan(1));
  });
});

describe("ReviewModerationRow", () => {
  it("одобряет отзыв на проверке", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ReviewModerationRow review={pending} />);

    expect(screen.getByText("На проверке")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Одобрить" }));

    // Строка получает отзыв пропсом, поэтому после решения смотрим только тост
    expect(await screen.findByText(/Отзыв одобрен/)).toBeInTheDocument();
  });

  it("отклоняет отзыв на проверке", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ReviewModerationRow review={pending} />);

    await user.click(screen.getByRole("button", { name: "Отклонить" }));
    expect(await screen.findByText(/Отзыв отклонён/)).toBeInTheDocument();
  });

  it("у отклонённого отзыва оставлено только одобрение", () => {
    renderWithProviders(
      <ReviewModerationRow review={{ ...pending, status: "REJECTED" }} />,
    );

    expect(screen.getByText("Отклонён")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Отклонить" })).toBeNull();
  });

  it("у одобренного отзыва оставлено только отклонение", () => {
    renderWithProviders(
      <ReviewModerationRow review={{ ...pending, status: "APPROVED" }} />,
    );

    expect(screen.getByText("Одобрен")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Одобрить" })).toBeNull();
  });

  it("показывает ошибку решения тостом", async () => {
    const user = userEvent.setup();
    server.use(
      http.patch(`${BASE}/admin/reviews/:id`, () =>
        HttpResponse.json({ message: "boom" }, { status: 500 }),
      ),
);

renderWithProviders(<ReviewModerationRow review={pending} />);
await user.click(screen.getByRole("button", { name: "Одобрить" }));
expect(await screen.findByText(/boom/)).toBeInTheDocument();
});
});

describe("ReviewModerationRow без контактов", () => {
  it("подставляет прочерки для email и товара", () => {
    renderWithProviders(
      <ReviewModerationRow
        review={{
          id: "rev-9",
          rating: 3,
          text: "Отзыв без привязок",
          status: "PENDING",
        }}
      />,
    );

    // Прочерки стоят на месте отсутствующих email и товара
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(2);
  });
});
