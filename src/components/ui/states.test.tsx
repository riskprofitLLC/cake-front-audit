import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PriceTag } from "./PriceTag";
import { EmptyState } from "./EmptyState";
import { ImageWithFallback } from "./ImageWithFallback";

/** Дизайн-система: цена, пустые состояния и фото-заглушка */

describe("PriceTag", () => {
  it("итоговую сумму и цену за кг показывает по-разному", () => {
    const { rerender } = render(<PriceTag value="2200.00" />);
    // Intl разделяет разряды пробелом — сверяем обе формы цены
    expect(screen.getByText(/2\s?200 ₽$/)).toBeInTheDocument();

    rerender(<PriceTag value="2200.00" perKg />);
    expect(screen.getByText(/2\s?200 ₽\/кг$/)).toBeInTheDocument();
  });

  it("без цены не падает", () => {
    render(<PriceTag value={null} />);
    expect(screen.getByText(/—|по запросу|0/)).toBeInTheDocument();
  });
});

describe("EmptyState", () => {
  it("показывает иллюстрацию, описание и действие", () => {
    render(
      <EmptyState
        title="Корзина пуста"
        description="Добавьте торт из каталога"
        action={<button type="button">В каталог</button>}
      />,
    );

    expect(screen.getByText("Корзина пуста")).toBeInTheDocument();
    expect(screen.getByText("Добавьте торт из каталога")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "В каталог" })).toBeInTheDocument();
  });

  it("без иллюстрации и описания остаётся только заголовок", () => {
    render(<EmptyState title="Ничего не найдено" illustration={false} />);

    expect(screen.getByText("Ничего не найдено")).toBeInTheDocument();
    expect(screen.queryByRole("img")).toBeNull();
  });
});

describe("ImageWithFallback", () => {
  it("без адреса сразу показывает заглушку", () => {
    render(<ImageWithFallback src={null} alt="Фото товара" />);

    expect(screen.getByRole("img", { name: "Фото товара" })).toHaveTextContent(
      "Фото скоро появится",
    );
  });

  it("свой класс заглушки применяется", () => {
    render(
      <ImageWithFallback
        src={null}
        alt="Фото товара"
        fallbackClassName="h-16 w-20"
      />,
    );

    expect(
      screen.getByRole("img", { name: "Фото товара" }).className,
    ).toContain("h-16 w-20");
  });

  it("на ошибке загрузки переключается на заглушку", () => {
    render(<ImageWithFallback src="/mock/cake-1.svg" alt="Фото товара" />);

    // next/image в jsdom не грузит картинку — сообщаем об ошибке загрузки
    const image = document.querySelector("img") as HTMLImageElement;
    expect(image).toBeInTheDocument();
    fireEvent.error(image);

    expect(screen.getByRole("img", { name: "Фото товара" })).toHaveTextContent(
      "Фото скоро появится",
    );
  });
});
