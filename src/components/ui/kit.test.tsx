import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Pagination } from "./Pagination";
import { Input } from "./Input";
import { Spinner } from "./Spinner";
import { Skeleton } from "./Skeleton";

/** Дизайн-система: пагинация, поле ввода, индикаторы и плейсхолдеры */

describe("Pagination", () => {
  it("на одной странице не рисуется", () => {
    render(<Pagination page={1} total={5} limit={12} onPageChange={() => {}} />);
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("листает страницы и сообщает выбранную", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
      <Pagination page={2} total={30} limit={12} onPageChange={onPageChange} />,
    );

    expect(screen.getByText("Страница 2 из 3")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Назад" }));
    expect(onPageChange).toHaveBeenCalledWith(1);

    await user.click(screen.getByRole("button", { name: "Вперёд" }));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it("на краях блокирует соответствующую кнопку", () => {
    const { rerender } = render(
      <Pagination page={1} total={30} limit={12} onPageChange={() => {}} />,
    );
    expect(screen.getByRole("button", { name: "Назад" })).toBeDisabled();

    rerender(
      <Pagination page={3} total={30} limit={12} onPageChange={() => {}} />,
    );
    expect(screen.getByRole("button", { name: "Вперёд" })).toBeDisabled();
  });
});

describe("Input", () => {
  it("без иконки не добавляет отступ под неё", () => {
    render(<Input placeholder="Имя" />);
    expect(screen.getByPlaceholderText("Имя").className).not.toContain("pl-10");
  });

  it("с иконкой добавляет отступ и скрывает её от скринридера", () => {
    render(<Input placeholder="Поиск" icon={<span data-testid="icon">🔍</span>} />);

    expect(screen.getByPlaceholderText("Поиск").className).toContain("pl-10");
    const icon = screen.getByTestId("icon").parentElement as HTMLElement;
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });
});

describe("Spinner", () => {
  it("обычный режим объявляется скринридеру как загрузка", () => {
    render(<Spinner />);
    const spinner = screen.getByRole("status");
    expect(spinner).toHaveAttribute("aria-label", "Загрузка");
    expect(spinner.className).toContain("h-5 w-5");
  });

  it("декоративный режим скрыт от скринридера", () => {
    const { container } = render(<Spinner decorative className="h-4 w-4" />);
    const spinner = container.querySelector(
      '[role="presentation"]',
    ) as HTMLElement;
    expect(spinner).toHaveAttribute("aria-hidden", "true");
    expect(spinner).not.toHaveAttribute("aria-label");
    // Свой класс заменяет размер по умолчанию
    expect(spinner.className).toContain("h-4 w-4");
  });
});

describe("Skeleton", () => {
  it("варианты задают форму плейсхолдера", () => {
    // Skeleton не принимает тестовые атрибуты — берём div внутри контейнера
    const skeleton = () =>
      document.body.querySelector("div > div") as HTMLElement;
    const { rerender } = render(<Skeleton />);
    expect(skeleton().className).toContain("rounded-card");
    expect(skeleton().className).toContain("h-6 w-full");

    rerender(<Skeleton variant="text" />);
    expect(skeleton().className).toContain("rounded-full");

    rerender(<Skeleton variant="circle" />);
    expect(skeleton().className).toContain("rounded-full");

    // Свой класс заменяет размер по умолчанию
    rerender(<Skeleton className="h-2 w-2" />);
    expect(skeleton().className).toContain("h-2 w-2");
  });
});
