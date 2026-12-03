import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { CatalogView } from "./CatalogView";
import { server } from "../../../test/mswServer";
import { renderWithProviders } from "../../../test/utils";

/** Каталог: панель фильтров, активные фильтры, скелетон и счётчик показанного */

async function openCatalog() {
  const user = userEvent.setup();
  renderWithProviders(<CatalogView />);
  await waitFor(() =>
    expect(screen.getByText("Найдено: 7")).toBeInTheDocument(),
  );
  return user;
}

describe("CatalogView фильтры", () => {
  it("показывает активные фильтры и сбрасывает их все сразу", async () => {
    const user = await openCatalog();

    await user.click(
      screen.getByRole("button", { name: "Пирожные и капкейки" }),
    );
    await waitFor(() =>
      expect(screen.getByText("Найдено: 2")).toBeInTheDocument(),
    );

    // Чип активного фильтра дополнительно предлагает убрать категорию
    expect(
      screen.getByRole("button", { name: /Убрать категорию/ }),
    ).toBeInTheDocument();

    // Сортировка тоже становится активным фильтром
    await user.selectOptions(screen.getByLabelText("Сортировка"), "priceAsc");
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /Сначала дешевле/ }),
      ).toBeInTheDocument(),
    );

    // «Сбросить всё» возвращает полный каталог без сортировки
    await user.click(screen.getByRole("button", { name: "Сбросить всё" }));
    await waitFor(() =>
      expect(screen.getByText("Найдено: 7")).toBeInTheDocument(),
    );
    expect(
      screen.queryByRole("button", { name: /Сначала дешевле/ }),
    ).toBeNull();
  });

  it("убирает поиск чипом активного фильтра", async () => {
    const user = await openCatalog();

    await user.type(screen.getByLabelText("Поиск по каталогу"), "Наполеон");
    await waitFor(() =>
      expect(screen.getByText("Найдено: 1")).toBeInTheDocument(),
    );

    await user.click(screen.getByRole("button", { name: /Убрать поиск/ }));
    await waitFor(() =>
      expect(screen.getByText("Найдено: 7")).toBeInTheDocument(),
    );
    const input = screen.getByLabelText(
      "Поиск по каталогу",
    ) as HTMLInputElement;
    expect(input.value).toBe("");
  });

  it("во время загрузки рисует скелетон формы карточки", async () => {
    // Задержка ответа держит каталог в состоянии загрузки
    server.use(
      http.get("/api/v1/products", async () => {
        await new Promise((resolve) => setTimeout(resolve, 200));
        return HttpResponse.json({ items: [], total: 0 });
      }),
    );
    renderWithProviders(<CatalogView />);

    // Скелетон повторяет карточку: фото 4/3 и строки текста
    const photos = document.querySelectorAll('[class*="aspect-[4/3]"]');
    expect(photos.length).toBeGreaterThan(0);
    expect(await screen.findByText(/Загружаем каталог…/)).toBeInTheDocument();
  });

  it("сообщает сколько товаров показано", async () => {
    await openCatalog();

    // Счётчик показанного живёт в polite-области для скринридера
    const counter = screen.getByText(/Показано 7 из 7/);
    expect(counter).toHaveAttribute("aria-live", "polite");
  });
});

describe("CatalogView чипы активных фильтров", () => {
  it("убирает категорию своим чипом", async () => {
    const user = await openCatalog();

    await user.click(screen.getByRole("button", { name: "Пирожные и капкейки" }));
    await waitFor(() =>
      expect(screen.getByText("Найдено: 2")).toBeInTheDocument(),
    );

    await user.click(screen.getByRole("button", { name: /Убрать категорию/ }));
    await waitFor(() =>
      expect(screen.getByText("Найдено: 7")).toBeInTheDocument(),
    );
    expect(
      screen.queryByRole("button", { name: /Убрать категорию/ }),
    ).toBeNull();
  });

  it("сбрасывает сортировку своим чипом", async () => {
    const user = await openCatalog();

    await user.selectOptions(screen.getByLabelText("Сортировка"), "priceAsc");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Сначала дешевле/ })).toBeInTheDocument(),
    );

    await user.click(screen.getByRole("button", { name: /Сбросить сортировку/ }));
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: /Сначала дешевле/ }),
      ).toBeNull(),
    );
  });
});
