import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { server } from "../../../test/mswServer";
import { OrderDetailPage } from "./OrderDetailPage";
import { api } from "@/lib/api/client";
import type { MyOrderDetail } from "@/lib/api/types";
import { useAuthStore } from "@/store/auth";
import { routerReplace } from "../../../test/nextNavigation";
import { createTestQueryClient, renderWithProviders } from "../../../test/utils";

/** Заявка покупателя: состав, суммы, фото и отзыв */

const ORDER_ID = "o-1001";

async function signIn(): Promise<void> {
  // Токен покупателя берём у мока по коду на email — его же ждут ручки кабинета
  const { data } = await api.post<{
    accessToken: string;
    customer: { id: string; email: string; name: string | null; phone: string | null };
  }>("/auth/customer/verify-code", { email: "anna@example.com", code: "123456" });
  useAuthStore.setState({ token: data.accessToken, customer: data.customer });
}

const detail = (overrides: Partial<MyOrderDetail> = {}): MyOrderDetail => ({
  id: ORDER_ID,
  number: 1001,
  status: "DONE",
  totalPrice: "4700.00",
  deliveryPrice: "300.00",
  prepaymentAmount: "2200.00",
  items: [],
  photos: [],
  ...overrides,
});

describe("OrderDetailPage", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, customer: null });
    routerReplace.mockClear();
  });

  it("без сессии проверяет вход и уводит на страницу кода", async () => {
    renderWithProviders(<OrderDetailPage orderId={ORDER_ID} />);

    expect(screen.getByText("Проверяем вход…")).toBeInTheDocument();
    await waitFor(() =>
      expect(routerReplace).toHaveBeenCalledWith(`/login?next=/cabinet/orders/${ORDER_ID}`),
    );
  });

  it("показывает скелетоны, пока заявка грузится", async () => {
    await signIn();
    const { container } = renderWithProviders(<OrderDetailPage orderId={ORDER_ID} />);

    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
    await waitFor(() =>
      expect(screen.getByRole("heading", { level: 1, name: "Заявка №1001" })).toBeInTheDocument(),
    );
  });

  it("раскрывает заявку из фикстур: связь, состав, суммы, фото и отзыв", async () => {
    await signIn();
    renderWithProviders(<OrderDetailPage orderId={ORDER_ID} />);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Заявка №1001" }),
    ).toBeInTheDocument();
    // Хлебные крошки ведут обратно в кабинет
    expect(screen.getByRole("link", { name: "Личный кабинет" })).toHaveAttribute(
      "href",
      "/cabinet",
    );
    expect(screen.getByText(/Создана 17 нояб., 12:15/)).toBeInTheDocument();

    // Получение и связь — все необязательные поля заполнены в фикстуре
    expect(screen.getByText(/20 ноября 2026 г., 12–14/)).toBeInTheDocument();
    expect(screen.getByText("Доставка курьером")).toBeInTheDocument();
    expect(screen.getByText("Москва, ул. Тверская, 12, кв. 5")).toBeInTheDocument();
    expect(screen.getByText(/Телефон, \+7 916 555-11-22/)).toBeInTheDocument();
    expect(screen.getByText("С днём рождения!")).toBeInTheDocument();
    expect(screen.getByText("Позвонить за час до доставки")).toBeInTheDocument();

    // Состав и разбивка сумм: итого = торты + доставка, остаток при получении
    expect(screen.getByText("Медовик классический")).toBeInTheDocument();
    expect(screen.getByText(/2\.00 кг/)).toBeInTheDocument();
    expect(screen.getByText(/2\s?200 ₽\/кг/)).toBeInTheDocument();
    expect(screen.getAllByText(/4\s?400 ₽/).length).toBeGreaterThan(0);
    // Сумма тортов совпадает с итогом строки состава
    expect(screen.getAllByText(/4\s?400 ₽/)).toHaveLength(2);
    expect(screen.getByText(/2\s?500 ₽/)).toBeInTheDocument();

    // Фото продавца и оставленный отзыв со статусом модерации
    expect(screen.getByAltText("Фото торта по заявке №1001")).toBeInTheDocument();
    expect(screen.getByLabelText("Оценка 5 из 5")).toBeInTheDocument();
    expect(screen.getByText("Отзыв опубликован на странице торта")).toBeInTheDocument();
    expect(screen.getByText(/Очень вкусный торт/)).toBeInTheDocument();
  });

  it("выполненная заявка без отзыва предлагает его оставить", async () => {
    server.use(
      http.get("/api/v1/orders/my/:id", () =>
        HttpResponse.json(detail({ review: null })),
      ),
    );
    await signIn();
    renderWithProviders(<OrderDetailPage orderId={ORDER_ID} />);

    expect(await screen.findByLabelText(/Впечатления о торте/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Отправить отзыв" })).toBeInTheDocument();
  });

  it("невыполненная заявка без отзыва объясняет, когда его можно оставить", async () => {
    server.use(
      http.get("/api/v1/orders/my/:id", () =>
        HttpResponse.json(detail({ status: "IN_PROGRESS", review: null })),
      ),
    );
    await signIn();
    renderWithProviders(<OrderDetailPage orderId={ORDER_ID} />);

    expect(
      await screen.findByText("Отзыв можно оставить после выполнения заявки."),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText(/Впечатления о торте/)).toBeNull();
  });

  it("самовывоз без адреса, надписи и фото скрывает лишние блоки", async () => {
    server.use(
      http.get("/api/v1/orders/my/:id", () =>
        HttpResponse.json(
          detail({
            deliveryMethod: "PICKUP",
            address: null,
            contactMethod: undefined,
            inscription: null,
            comment: null,
            items: [{ weightKg: "2.00", lineTotal: "4400.00" }],
          }),
        ),
      ),
    );
    await signIn();
    renderWithProviders(<OrderDetailPage orderId={ORDER_ID} />);

    expect(await screen.findByText("Самовывоз")).toBeInTheDocument();
    // Адрес показываем только для доставки, надпись и комментарий — когда есть
    expect(screen.queryByText("Адрес")).toBeNull();
    expect(screen.queryByText("Надпись на торте")).toBeNull();
    expect(screen.queryByText("Комментарий")).toBeNull();
    // Строка состава без названия и цены за кг — подставляет «Торт»
    expect(screen.getByText("Торт")).toBeInTheDocument();
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
    // Фото продавец ещё не прикрепил
    expect(screen.getByText(/Продавец прикрепит фото после готовности/)).toBeInTheDocument();
  });

  it("показывает бейдж запроса на отмену у продавца", async () => {
    server.use(
      http.get("/api/v1/orders/my/:id", () =>
        HttpResponse.json(detail({ status: "IN_PROGRESS", cancelRequested: true })),
      ),
    );
    await signIn();
    renderWithProviders(<OrderDetailPage orderId={ORDER_ID} />);

    expect(
      await screen.findByText("Запрос на отмену у продавца"),
    ).toBeInTheDocument();
  });

  it("отправленный отзыв просит страницу перечитать заявку", async () => {
    let calls = 0;
    server.use(
      http.get("/api/v1/orders/my/:id", () => {
        calls += 1;
        return HttpResponse.json(detail({ review: null }));
      }),
    );
    await signIn();
    const user = userEvent.setup();
    renderWithProviders(<OrderDetailPage orderId={ORDER_ID} />);

    await user.click(await screen.findByRole("radio", { name: "5 из 5" }));
    await user.type(screen.getByLabelText(/Впечатления о торте/), "Отличный торт");
    await user.click(screen.getByRole("button", { name: "Отправить отзыв" }));

    expect(await screen.findByText(/Ваш отзыв отправлен на проверку/)).toBeInTheDocument();
    // onSubmitted инвалидирует кеш заявки — страница запрашивает её снова
    await waitFor(() => expect(calls).toBeGreaterThan(1));
  });

  it("обходится без телефона, цены за кг и блока фото", async () => {
    server.use(
      http.get("/api/v1/orders/my/:id", () =>
        HttpResponse.json(
          detail({
            contactMethod: "TELEGRAM",
            phone: undefined,
            items: [{ productTitle: "Капкейки ассорти", weightKg: "0.50", lineTotal: "950.00" }],
            photos: undefined,
          }),
        ),
      ),
    );
    await signIn();
    renderWithProviders(<OrderDetailPage orderId={ORDER_ID} />);

    // Связь без телефона — подпись способа связи остаётся одной
    expect(await screen.findByText("Telegram")).toBeInTheDocument();
    expect(screen.queryByText(/^Телефон,/)).toBeNull();
    // Строка состава опознаётся по названию товара, а не по id
    expect(screen.getByText("Капкейки ассорти")).toBeInTheDocument();
    expect(screen.getByText(/Продавец прикрепит фото после готовности/)).toBeInTheDocument();
  });

  it("заявка без строк состава отдаёт пустую таблицу", async () => {
    server.use(
      http.get("/api/v1/orders/my/:id", () =>
        HttpResponse.json(detail({ items: undefined })),
      ),
    );
    await signIn();
    renderWithProviders(<OrderDetailPage orderId={ORDER_ID} />);

    expect(await screen.findByText("Состав заявки")).toBeInTheDocument();
    // Без строк состава показываем сообщение вместо списка
    expect(screen.getByText("Состав заявки недоступен.")).toBeInTheDocument();
    // Торты считаются от итога без доставки
    expect(screen.getByText(/4\s?400 ₽/)).toBeInTheDocument();
  });

  it("неизвестная заявка даёт сообщение и повторный запрос", async () => {
    let calls = 0;
    server.use(
      http.get("/api/v1/orders/my/:id", () => {
        calls += 1;
        return HttpResponse.json(
          { statusCode: 404, message: "Order not found" },
          { status: 404 },
        );
      }),
    );
    await signIn();
    const user = userEvent.setup();
    renderWithProviders(<OrderDetailPage orderId={ORDER_ID} />);

    expect(await screen.findByText("Заявка не найдена")).toBeInTheDocument();
    expect(screen.getByText("Order not found")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "К списку заявок" })).toHaveAttribute(
      "href",
      "/cabinet",
    );

    await user.click(screen.getByRole("button", { name: "Повторить" }));
    await waitFor(() => expect(calls).toBeGreaterThan(1));
  });

  it("на 401 уводит на вход по коду", async () => {
    server.use(
      http.get("/api/v1/orders/my/:id", () =>
        HttpResponse.json({ statusCode: 401, message: "Unauthorized" }, { status: 401 }),
      ),
    );
    await signIn();
    renderWithProviders(<OrderDetailPage orderId={ORDER_ID} />);

    await waitFor(() =>
      expect(routerReplace).toHaveBeenCalledWith(`/login?next=/cabinet/orders/${ORDER_ID}`),
    );
  });

  it("фото исчезают между проверкой и отрисовкой — блок остаётся пустым", async () => {
    server.use(
      http.get("/api/v1/orders/my/:id", () =>
        HttpResponse.json(detail({ review: null })),
      ),
    );
    await signIn();
    const queryClient = createTestQueryClient();
    let reads = 0;
    // Гонка ответа API: первое чтение видит фото, повторное — уже нет
    const racy = detail() as MyOrderDetail;
    Object.defineProperty(racy, "photos", {
      configurable: true,
      get() {
        reads += 1;
        return reads === 1 ? [{ url: "/mock/cake-race.svg" }] : undefined;
      },
    });
    queryClient.setQueryData(["cabinet", "order", ORDER_ID], racy);

    renderWithProviders(<OrderDetailPage orderId={ORDER_ID} />, queryClient);

    // Повторный запрос отдаёт заявку без фото — вместо сетки пустое состояние
    expect(
      await screen.findByText(/Продавец прикрепит фото после готовности/),
    ).toBeInTheDocument();
    expect(screen.queryByAltText("Фото торта по заявке №1001")).toBeNull();
    expect(reads).toBeGreaterThan(1);
  });
});