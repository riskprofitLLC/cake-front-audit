import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { CatalogView } from "./CatalogView";
import { useCartStore } from "@/store/cart";
import { server } from "../../../test/mswServer";
import { renderWithProviders } from "../../../test/utils";
import { routerReplace, setSearchParams } from "../../../test/nextNavigation";

/** Каталог: поиск, фильтр категории, сортировка, «показать ещё», пустое состояние */

// Публичный каталог отдаёт только опубликованные и неархивные товары:
// черновик «Безе с лаймом» из фикстур виден лишь в кабинете продавца,
// поэтому в выборке 7 товаров из 8 (API-CONTRACT.md, GET /products)
const PUBLISHED_TOTAL = 7;

const cards = () => screen.queryAllByRole("heading", { level: 3 });

async function openCatalog(expectedTotal = PUBLISHED_TOTAL) {
  const user = userEvent.setup();
  renderWithProviders(<CatalogView />);
  await waitFor(() =>
    expect(screen.getByText(`Найдено: ${expectedTotal}`)).toBeInTheDocument(),
  );
  return user;
}

describe("CatalogView ошибка загрузки", () => {
  it("показывает причину и кнопку «Повторить» вместо пустого экрана", async () => {
    server.use(http.get("/api/v1/products", () => HttpResponse.error()));

    renderWithProviders(<CatalogView />);

    expect(
      await screen.findByText("Каталог не загрузился"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Повторить" }),
    ).toBeInTheDocument();
  });
});

describe("CatalogView", () => {
  it("показывает все опубликованные товары и счётчик найденного", async () => {
    await openCatalog();
    expect(cards()).toHaveLength(PUBLISHED_TOTAL);
    expect(screen.getByText("Медовик классический")).toBeInTheDocument();
  });

  it("ищет по названию с дебаунсом и умеет сбрасывать фильтры", async () => {
    const user = await openCatalog();

    await user.type(screen.getByLabelText("Поиск по каталогу"), "Наполеон");
    await waitFor(() => expect(screen.getByText("Найдено: 1")).toBeInTheDocument(), {
      timeout: 3000,
    });
    expect(cards()).toHaveLength(1);
    expect(screen.getByText("Наполеон")).toBeInTheDocument();

    // Пустое состояние после нерелевантного запроса + кнопка сброса
    await user.clear(screen.getByLabelText("Поиск по каталогу"));
    await user.type(screen.getByLabelText("Поиск по каталогу"), "абракадабра");
    await waitFor(() => expect(screen.getByText("Ничего не найдено")).toBeInTheDocument(), {
      timeout: 3000,
    });

    await user.click(screen.getByRole("button", { name: "Сбросить фильтры" }));
    await waitFor(
      () => expect(screen.getByText(`Найдено: ${PUBLISHED_TOTAL}`)).toBeInTheDocument(),
      { timeout: 3000 },
    );
  });

  it("фильтрует по категории чипами", async () => {
    const user = await openCatalog();

    await user.click(screen.getByRole("button", { name: "Пирожные и капкейки" }));
    await waitFor(() => expect(screen.getByText("Найдено: 2")).toBeInTheDocument());
    expect(cards().map((node) => node.textContent)).toEqual([
      "Капкейки ассорти",
      "Чизкейк Нью-Йорк",
    ]);

    // Чип «Все» возвращает полный каталог
    await user.click(screen.getByRole("button", { name: "Все" }));
    await waitFor(() =>
      expect(screen.getByText(`Найдено: ${PUBLISHED_TOTAL}`)).toBeInTheDocument(),
    );
  });

  it("сортирует по цене за кг в обе стороны", async () => {
    const user = await openCatalog();
    const sort = screen.getByLabelText("Сортировка");

    await user.selectOptions(sort, "priceAsc");
    await waitFor(() =>
      expect(cards()[0]).toHaveTextContent("Капкейки ассорти"),
    );
    const asc = cards().map((node) => node.textContent);
    expect(asc[0]).toBe("Капкейки ассорти"); // 1900 ₽/кг
    expect(asc[asc.length - 1]).toBe('Набор «Сладкий стол»'); // 3400 ₽/кг

    await user.selectOptions(sort, "priceDesc");
    await waitFor(() =>
      expect(cards()[0]).toHaveTextContent('Набор «Сладкий стол»'),
    );
  });

  it("догружает следующую страницу кнопкой «Показать ещё»", async () => {
    const many = Array.from({ length: 15 }, (_, index) => ({
      id: `p-${index}`,
      slug: `tort-${index}`,
      title: `Торт ${index}`,
      category: {
        id: "11111111-1111-4111-8111-111111111111",
        slug: "torty",
        title: "Торты",
      },
      coverUrl: null,
      pricePerKg: String(2000 + index),
      minWeightKg: null,
      maxWeightKg: null,
      bakingDays: 2,
      effectivePrepaymentPercent: 50,
    }));
    server.use(
      http.get("/api/v1/products", ({ request }) => {
        const url = new URL(request.url);
        const page = Number(url.searchParams.get("page") ?? "1");
        const limit = Number(url.searchParams.get("limit") ?? "12");
        const start = (page - 1) * limit;
        return HttpResponse.json({
          items: many.slice(start, start + limit),
          total: many.length,
        });
      }),
    );

    const user = await openCatalog(15);
    expect(cards()).toHaveLength(12);

    await user.click(screen.getByRole("button", { name: "Показать ещё" }));
    await waitFor(() => expect(cards()).toHaveLength(15));
    expect(screen.queryByRole("button", { name: "Показать ещё" })).toBeNull();
  });

  it("открывает корзину из каталога и показывает пустое состояние", async () => {
    const user = await openCatalog();

    await user.click(screen.getByRole("button", { name: /Открыть корзину/ }));
    const dialog = screen.getByRole("dialog", { name: "Корзина" });
    expect(within(dialog).getByText("Корзина пуста")).toBeInTheDocument();
  });

  // Ссылки из sitemap.xml ведут в каталог с параметрами — они должны работать
  it("читает категорию из параметров адреса", async () => {
    setSearchParams({ categorySlug: "pirozhnye" });

    await openCatalog(2);

    expect(cards().map((node) => node.textContent)).toEqual([
      "Капкейки ассорти",
      "Чизкейк Нью-Йорк",
    ]);
    expect(screen.getByRole("button", { name: "Пирожные и капкейки" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("читает поисковый запрос из параметров адреса", async () => {
    setSearchParams({ q: "Наполеон" });

    await openCatalog(1);

    expect(screen.getByLabelText("Поиск по каталогу")).toHaveValue("Наполеон");
    expect(screen.getByText("Наполеон")).toBeInTheDocument();
  });

  it("читает сортировку из параметров адреса", async () => {
    setSearchParams({ sort: "priceDesc" });

    await openCatalog();

    await waitFor(() => expect(cards()[0]).toHaveTextContent('Набор «Сладкий стол»'));
    expect(screen.getByLabelText("Сортировка")).toHaveValue("priceDesc");
  });

  it("выгружает выбранные фильтры обратно в адрес", async () => {
    const user = await openCatalog();

    await user.click(screen.getByRole("button", { name: "Пирожные и капкейки" }));
    await waitFor(() => expect(screen.getByText("Найдено: 2")).toBeInTheDocument());

    expect(routerReplace).toHaveBeenCalledWith("/?categorySlug=pirozhnye", { scroll: false });
  });
});
describe("CatalogView корзина", () => {
  it("показывает счётчик корзины и открывает её из каталога", async () => {
    useCartStore.setState({
      items: [
        {
          productId: "aaaaaaaa-aaaa-4aaa-8aaa-000000000001",
          slug: "medovik",
          title: "Медовик классический",
          pricePerKg: "2200.00",
          weightKg: 2,
        },
      ],
    });
    const user = userEvent.setup();
    renderWithProviders(<CatalogView />);

    // Счётчик появляется после гиддратации persist-стора
    const cartButton = await waitFor(() =>
      screen.getByRole("button", { name: /Открыть корзину, позиций: 1/ }),
    );
    expect(cartButton).toHaveTextContent("Корзина (1)");

    await user.click(cartButton);
    expect(await screen.findByRole("dialog", { name: "Корзина" })).toBeInTheDocument();

    // Закрытие возвращает каталог
    await user.click(screen.getByRole("button", { name: "Закрыть" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Корзина" })).toBeNull(),
    );
  });
});

describe("CatalogView пустой каталог", () => {
  it("без фильтров и без товаров не предлагает сбросить фильтры", async () => {
    server.use(
      http.get("/api/v1/products", () => HttpResponse.json({ items: [], total: 0 })),
    );
    renderWithProviders(<CatalogView />);

    expect(await screen.findByText("Ничего не найдено")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Сбросить фильтры" })).toBeNull();
  });
});
