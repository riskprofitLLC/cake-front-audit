import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithProviders } from "../../../../test/utils";
import AdminChatsRoute, { metadata } from "./page";

/** Маршрут раздела «Переписка»: отдаёт экран диалогов кабинета */

describe("AdminChatsRoute", () => {
  it("описан заголовком и описанием раздела", () => {
    expect(metadata.title).toBe("Переписка");
    expect(String(metadata.description)).toContain("Диалоги с покупателями");
  });

  it("показывает список диалогов из фикстур", async () => {
    renderWithProviders(<AdminChatsRoute />);

    expect(await screen.findByText("anna@example.com")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Обновить/i }),
    ).toBeInTheDocument();
  });
});
