import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusTimeline } from "./StatusTimeline";
import type { OrderStatus } from "@/lib/api/types";
import { renderWithProviders } from "../../../test/utils";

/** Таймлайн статусов заявки: шаги, текущий статус и ветка отмены */

describe("StatusTimeline", () => {
  it("показывает текущий шаг и номер по пути заявки", () => {
    renderWithProviders(<StatusTimeline status="IN_PROGRESS" />);

    // Текущий статус виден и подписью шага, и строкой итога таймлайна
    expect(screen.getAllByText("В работе").length).toBeGreaterThan(1);
    expect(screen.getByText(/шаг 3 из 5/)).toBeInTheDocument();
    // Пройденные и предстоящие шаги перечислены подписями списка
    expect(screen.getByLabelText("Новая — пройден")).toBeInTheDocument();
    expect(screen.getByLabelText("Готова")).toBeInTheDocument();
  });

  it("для отменённой заявки показывает отдельную ветку без шагов", () => {
    renderWithProviders(<StatusTimeline status="CANCELLED" />);

    expect(screen.getByText("Заявка отменена")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Заявка отменена" })).toBeInTheDocument();
    expect(screen.queryByText(/шаг/)).toBeNull();
  });

  it("статус вне пути контракта не ломает таймлайн", () => {
    // Защита от данных вне контракта: шаг не найден, подсказки нет
    renderWithProviders(<StatusTimeline status={"UNKNOWN" as OrderStatus} />);

    expect(screen.getByText(/шаг 0 из 5/)).toBeInTheDocument();
  });
});