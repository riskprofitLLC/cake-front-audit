import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { FaqSection } from "./FaqSection";
import { renderWithProviders } from "../../../test/utils";

describe("FaqSection", () => {
  it("раскрывает и сворачивает ответ аккордеоном", async () => {
    const user = userEvent.setup();
    renderWithProviders(<FaqSection />);

    const trigger = screen.getByRole("button", {
      name: /За сколько дней нужно заказывать торт/,
    });
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByText(/От 1 до 3 дней в зависимости от торта/),
    ).toBeVisible();

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("держит открытым только один вопрос", async () => {
    const user = userEvent.setup();
    renderWithProviders(<FaqSection />);

    const first = screen.getByRole("button", {
      name: /За сколько дней нужно заказывать торт/,
    });
    const second = screen.getByRole("button", {
      name: /Как считается стоимость/,
    });

    await user.click(first);
    await user.click(second);

    await waitFor(() =>
      expect(first).toHaveAttribute("aria-expanded", "false"),
    );
    expect(second).toHaveAttribute("aria-expanded", "true");
  });
});
