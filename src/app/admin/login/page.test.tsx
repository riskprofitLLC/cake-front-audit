import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AdminLoginPage from "./page";

/** Страница входа продавца отдаёт форму кабинета без оболочки разделов */

describe("AdminLoginPage", () => {
  it("показывает форму входа продавца", () => {
    render(<AdminLoginPage />);

    expect(screen.getByLabelText(/^Пароль/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Логин/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Войти" })).toBeInTheDocument();
  });

  it("не показывает меню разделов кабинета", () => {
    render(<AdminLoginPage />);

    expect(
      screen.queryByRole("navigation", { name: "Разделы кабинета" }),
    ).not.toBeInTheDocument();
  });
});
