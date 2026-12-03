import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ErrorPage from "./error";
import Loading from "./loading";
import NotFound from "./not-found";
import { Providers } from "./providers";
import manifest from "./manifest";

/** Общие экраны приложения: 500, загрузка, 404, провайдеры и манифест */

describe("общие экраны приложения", () => {
  it("500 объясняет сбой и даёт повторить", async () => {
    const reset = vi.fn();
    const error = Object.assign(new Error("Бум"), { digest: "d1" });
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    render(<ErrorPage error={error} reset={reset} />);

    expect(screen.getByText("Ошибка 500")).toBeInTheDocument();
    expect(screen.getByText("Что-то сломалось")).toBeInTheDocument();
    // Подробности уходят в консоль, пользователю — понятный текст
    expect(consoleError).toHaveBeenCalledWith(error);

    await userEvent.setup().click(screen.getByRole("button", { name: "Повторить" }));
    expect(reset).toHaveBeenCalled();

    consoleError.mockRestore();
  });

  it("скелет загрузки помечает страницу как занятую", () => {
    render(<Loading />);

    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Загрузка страницы…")).toBeInTheDocument();
  });

  it("404 предлагает каталог и главную", () => {
    render(<NotFound />);

    expect(screen.getByText("Ошибка 404")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Смотреть торты" }),
    ).toHaveAttribute("href", "/cakes");
    expect(screen.getByRole("link", { name: "На главную" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("провайдеры отрисовывают детей внутри QueryClient и тостов", () => {
    render(
      <Providers>
        <button type="button">Ребёнок</button>
      </Providers>,
    );

    expect(screen.getByRole("button", { name: "Ребёнок" })).toBeInTheDocument();
  });

  it("манифест описывает установку витрины на телефон", () => {
    const data = manifest();

    expect(data.name).toContain("Сладкая жизнь");
    expect(data.short_name).toBe("Сладкая жизнь");
    expect(data.start_url).toBe("/");
    expect(data.display).toBe("standalone");
    expect(data.theme_color).toBe("#fbf3e7");
    expect(data.icons?.length).toBeGreaterThan(0);
    expect(data.shortcuts).toEqual([
      { name: "Каталог тортов", url: "/cakes" },
      { name: "Оформить заявку", url: "/order" },
    ]);
  });
});
