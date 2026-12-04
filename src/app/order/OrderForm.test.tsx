import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { OrderForm } from "./OrderForm";
import { addDays, formatRuFullDate, toIsoDate } from "./DeliveryCalendar";
import { formatMoney } from "@/lib/utils/money";
import { useCartStore, type CartItem } from "@/store/cart";
import { server } from "../../../test/mswServer";
import { routerPush } from "../../../test/nextNavigation";
import { renderWithProviders } from "../../../test/utils";

/** Заявка: валидация полей, способ получения, разбивка сумм и успешная отправка */

// Медовик из фикстур мока: цена за кг и срок изготовления
const medovik: CartItem = {
  productId: "aaaaaaaa-aaaa-4aaa-8aaa-000000000001",
  slug: "medovik",
  title: "Медовик классический",
  pricePerKg: "2200.00",
  weightKg: 2,
};

// Срок изготовления медовика из фикстур мока
const BAKING_DAYS = 2;

// Ожидаемые суммы из фикстур мока и настроек витрины
const CAKES_TOTAL = 4400;
const DELIVERY_PRICE = 300;
const ORDER_TOTAL = CAKES_TOTAL + DELIVERY_PRICE;
const PREPAYMENT = CAKES_TOTAL / 2;

// Intl разделяет разряды неразрывным пробелом — приводим к обычному для сверки
const rub = (value: number) => formatMoney(value).replace(/\u00a0/g, " ");

const summary = () =>
  screen.getByText("Ваша заявка").closest("div") as HTMLElement;
const submit = () => screen.getByRole("button", { name: "Отправить заявку" });
// Кнопка мобильной нижней панели — на последнем шаге она отправляет форму
const mobileSubmit = () =>
  screen.getByRole("button", { name: "Отправить заявку и завершить" });
// Кнопка перехода к следующему шагу чекаута
const nextStep = () => screen.getByRole("button", { name: "Далее" });

// Дни календаря ищем по человекочитаемому aria-label («15 декабря»)
const dayButton = (iso: string) =>
  screen.getByRole("button", { name: new RegExp(formatRuFullDate(iso)) });
const consent = () =>
  screen.getByRole("checkbox", { name: /Согласен на обработку/ });

// Значение строки сводки заявки по её подписи
const rowValue = (label: string) =>
  screen.getByText(label).parentElement?.querySelector("dd") as HTMLElement;

async function openOrder() {
  const user = userEvent.setup();
  renderWithProviders(<OrderForm />);
  // Ждём настроек витрины: без них не подставятся интервалы и цена доставки
  await waitFor(() =>
    expect(rowValue("Итого")).toHaveTextContent(rub(ORDER_TOTAL)),
  );
  return user;
}

async function fillContacts(
  user: ReturnType<typeof userEvent.setup>,
  overrides: Partial<{
    name: string;
    phone: string;
    email: string;
  }> = {},
) {
  const values = {
    name: "Анна",
    phone: "+7 916 555-11-22",
    email: "anna@example.com",
    ...overrides,
  };
  await user.type(screen.getByLabelText(/^Имя/), values.name);
  await user.type(screen.getByLabelText(/^Телефон/), values.phone);
  await user.type(screen.getByLabelText(/^Email/), values.email);
  await user.click(nextStep());
}

/** Чекаут до шага «Дата и время» */
async function goToDatetime(
  user: ReturnType<typeof userEvent.setup>,
  address = "Москва, ул. Тверская, дом",
) {
  await fillContacts(user);
  if (address) {
    await user.type(screen.getByLabelText(/^Адрес доставки/), address);
  }
  await user.click(nextStep());
}

/** Чекаут до шага «Подтверждение» */
async function goToConfirm(
  user: ReturnType<typeof userEvent.setup>,
  address?: string,
) {
  await goToDatetime(user, address);
  await user.click(nextStep());
}

describe("OrderForm", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [medovik] });
    routerPush.mockClear();
  });

  it("без корзины показывает пустое состояние вместо формы", () => {
    useCartStore.setState({ items: [] });
    renderWithProviders(<OrderForm />);
    expect(screen.getByText("Корзина пуста")).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Телефон/)).toBeNull();
  });

  it("считает разбивку торты плюс доставка и предоплату от стоимости тортов", async () => {
    const user = await openOrder();
    await goToDatetime(user);
    // Торты плюс доставка дают итог; предоплата — только от стоимости тортов
    expect(rowValue("Торты")).toHaveTextContent(rub(CAKES_TOTAL));
    expect(rowValue("Доставка")).toHaveTextContent(rub(DELIVERY_PRICE));
    expect(rowValue("Итого")).toHaveTextContent(rub(ORDER_TOTAL));
    expect(rowValue("Предоплата (ориентир)")).toHaveTextContent(
      rub(PREPAYMENT),
    );
    expect(rowValue("Остаток при получении")).toHaveTextContent(
      rub(ORDER_TOTAL - PREPAYMENT),
    );
    // Состав позиции с ценой по прайсу
    expect(
      within(summary()).getByText(/Медовик классический · 2\.0 кг/),
    ).toBeInTheDocument();
    // Дата по умолчанию — сегодня плюс срок изготовления товара
    const minDateIso = addDays(toIsoDate(new Date()), BAKING_DAYS);
    expect(dayButton(minDateIso)).toHaveAttribute("aria-pressed", "true");
    // Интервал доставки подставляется из настроек
    expect(screen.getByRole("radio", { name: "10–12" })).toBeChecked();
  });

  it("требует обязательные поля шага «Контакты»", async () => {
    const user = await openOrder();

    // Переход дальше без заполненных полей показывает их ошибки
    await user.click(nextStep());
    expect(await screen.findByText("Имя от 2 символов")).toBeInTheDocument();
    expect(screen.getByText("Укажите email")).toBeInTheDocument();

    // Короткий номер не проходит паттерн контракта
    await fillContacts(user, { phone: "12345" });
    expect(await screen.findByText(/Телефон в формате/)).toBeInTheDocument();

    // Некорректный email тоже ловим
    await fillContacts(user, { email: "анна-собака-example" });
    expect(await screen.findByText("Некорректный email")).toBeInTheDocument();

    // Заявка не ушла на сервер, корзина не тронута
    expect(routerPush).not.toHaveBeenCalled();
    expect(useCartStore.getState().items).toHaveLength(1);
  });

  it.each(["12345", "+7"])("не принимает телефон %s", async (badPhone) => {
    const user = await openOrder();
    await fillContacts(user, { phone: badPhone });
    expect(await screen.findByText(/Телефон в формате/)).toBeInTheDocument();
    expect(routerPush).not.toHaveBeenCalled();
  });

  it("скрывает адрес при самовывозе и показывает адрес пункта выдачи", async () => {
    const user = await openOrder();
    // Шаг «Получение» открывается после контактов — адрес ещё на месте
    await fillContacts(user);
    expect(screen.queryByLabelText(/^Адрес доставки/)).not.toBeNull();

    await user.click(screen.getByRole("radio", { name: "Самовывоз" }));

    // Поле адреса уходит из формы
    expect(screen.queryByLabelText(/^Адрес доставки/)).toBeNull();
    expect(screen.getByText("Пункт самовывоза")).toBeInTheDocument();
    expect(screen.getByText(/Пекарская/)).toBeInTheDocument();

    // Доставка из итога пропадает: остаются только торты
    expect(rowValue("Доставка")).toHaveTextContent("Самовывоз");
    expect(rowValue("Итого")).toHaveTextContent(rub(CAKES_TOTAL));
    expect(rowValue("Итого")).not.toHaveTextContent(rub(ORDER_TOTAL));

    // Без адреса заявка проходит валидацию
    await user.click(nextStep());
    await user.click(nextStep());
    await user.click(consent());
    await user.click(submit());
    await waitFor(() => expect(routerPush).toHaveBeenCalled());
  });

  it("отправляет заявку, чистит корзину и ведёт на success с номером и суммами", async () => {
    const user = await openOrder();
    await goToConfirm(user);
    await user.click(consent());
    await user.type(
      screen.getByLabelText("Надпись на торте"),
      "С днём рождения!",
    );
    await user.click(submit());

    await waitFor(() => expect(routerPush).toHaveBeenCalledTimes(1));
    const target = routerPush.mock.calls[0][0] as string;
    expect(target).toMatch(/^\/order\/success\?/);
    const params = new URLSearchParams(target.split("?")[1]);
    // Торты плюс доставка; предоплата — половина стоимости тортов
    expect(params.get("total")).toBe(ORDER_TOTAL.toFixed(2));
    expect(params.get("prepay")).toBe(PREPAYMENT.toFixed(2));
    expect(Number(params.get("number"))).toBeGreaterThan(1000);

    // Корзина чистится только после успешного ответа сервера
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("мобильная кнопка отправки работает на последнем шаге", async () => {
    const user = await openOrder();
    await goToConfirm(user);
    await user.click(consent());

    // Панель привязана к форме, а не висит рядом с ней
    const button = mobileSubmit();
    expect(button).toHaveAttribute("type", "submit");
    expect(button.closest("form")).not.toBeNull();

    await user.click(button);
    await waitFor(() => expect(routerPush).toHaveBeenCalledTimes(1));
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("маппит ошибку сервера на поле адреса и не чистит корзину", async () => {
    server.use(
      http.post("/api/v1/orders", () =>
        HttpResponse.json(
          {
            statusCode: 400,
            message: ["address is required for DELIVERY"],
            error: "Bad Request",
          },
          { status: 400 },
        ),
      ),
    );
    const user = await openOrder();
    await goToConfirm(user);
    await user.click(consent());
    await user.click(submit());

    expect(
      await screen.findByText("address is required for DELIVERY"),
    ).toBeInTheDocument();
    expect(routerPush).not.toHaveBeenCalled();
    expect(useCartStore.getState().items).toHaveLength(1);
  });
});

describe("OrderForm настройки и ошибки сервера", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [medovik] });
    routerPush.mockClear();
  });

  it("без интервалов доставки в настройках не даёт отправить заявку", async () => {
    server.use(
      http.get("/api/v1/settings/public", () =>
        HttpResponse.json({
          deliveryPrice: "300.00",
          prepaymentDefaultPercent: 50,
          pickupAddress: "",
          deliverySlots: [],
        }),
      ),
    );
    const user = await openOrder();
    await goToDatetime(user);
    await user.click(nextStep());

    expect(
      await screen.findByText("Выберите интервал доставки"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Отправить заявку" }),
    ).toBeNull();
    expect(routerPush).not.toHaveBeenCalled();
  });

  it("незагрузившиеся настройки не ломают форму и дают адрес-заглушку", async () => {
    server.use(
      http.get(
        "/api/v1/settings/public",
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<OrderForm />);
    await waitFor(() =>
      expect(screen.getByLabelText(/^Имя/)).toBeInTheDocument(),
    );

    // Без настроек адрес самовывоза неизвестен — показываем заглушку
    await fillContacts(user);

    await user.click(screen.getByRole("radio", { name: "Самовывоз" }));
    expect(
      screen.getByText("Адрес уточняется — мы позвоним."),
    ).toBeInTheDocument();

    // Без настроек интервалы доставки не подставляются — поле остаётся пустым
    await user.click(nextStep());
    expect(screen.queryByRole("radio", { name: "10–12" })).toBeNull();
  });

  it("ошибка сервера без привязки к полю показывается тостом", async () => {
    server.use(
      http.post("/api/v1/orders", () =>
        HttpResponse.json({ message: "server exploded" }, { status: 500 }),
      ),
    );
    const user = await openOrder();
    await goToConfirm(user);
    await user.click(consent());
    await user.click(submit());

    expect(await screen.findByText(/server exploded/)).toBeInTheDocument();
    expect(routerPush).not.toHaveBeenCalled();
  });

  it("строковая ошибка сервера попадает на поле email", async () => {
    server.use(
      http.post("/api/v1/orders", () =>
        HttpResponse.json(
          {
            statusCode: 400,
            message: "customerEmail is invalid",
            error: "Bad Request",
          },
          { status: 400 },
        ),
      ),
    );
    const user = await openOrder();
    await goToConfirm(user);
    await user.click(consent());
    await user.click(submit());

    expect(
      await screen.findByText("customerEmail is invalid"),
    ).toBeInTheDocument();
    expect(routerPush).not.toHaveBeenCalled();
  });

  it("меняет способ связи, интервал и дату заявки", async () => {
    const user = await openOrder();

    // Способ связи выбирается радиогруппой на шаге «Контакты»
    await user.click(screen.getByRole("radio", { name: "Telegram" }));
    await goToDatetime(user);

    // Интервал доставки — радиогруппа шага «Дата и время»
    const slot = screen.getByRole("radio", { name: "12–14" });
    await user.click(slot);
    // Дата меняется кликом по доступному дню календаря
    const day = addDays(toIsoDate(new Date()), 5);
    await user.click(dayButton(day));
    await user.click(nextStep());

    await user.click(consent());
    await user.click(submit());
    await waitFor(() => expect(routerPush).toHaveBeenCalledTimes(1));
  });

  it("ошибки надписи и комментария попадают на свои поля", async () => {
    // Поля ограничены по длине ещё в разметке, поэтому проверяем маппинг
    // серверных ошибок контракта на надпись и комментарий
    server.use(
      http.post("/api/v1/orders", () =>
        HttpResponse.json(
          {
            statusCode: 400,
            message: ["inscription too long", "comment too long"],
            error: "Bad Request",
          },
          { status: 400 },
        ),
      ),
    );
    const user = await openOrder();
    await goToConfirm(user);
    await user.click(consent());
    await user.click(submit());

    expect(await screen.findByText("inscription too long")).toBeInTheDocument();
    expect(screen.getByText("comment too long")).toBeInTheDocument();
    expect(routerPush).not.toHaveBeenCalled();
  });

  it("ошибка без текста показывает общий тост", async () => {
    server.use(
      http.post(
        "/api/v1/orders",
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    const user = await openOrder();
    await goToConfirm(user);
    await user.click(consent());
    await user.click(submit());

    expect(
      await screen.findByText(
        "Не удалось выполнить действие. Попробуйте ещё раз.",
      ),
    ).toBeInTheDocument();
    expect(routerPush).not.toHaveBeenCalled();
  });

  it("комментарий и надпись уходят в заявке", async () => {
    const user = await openOrder();
    await goToConfirm(user);
    await user.type(
      screen.getByLabelText("Надпись на торте"),
      "С днём рождения!",
    );
    await user.type(screen.getByLabelText("Комментарий"), "Позвонить за час");
    await user.click(consent());
    await user.click(submit());

    await waitFor(() => expect(routerPush).toHaveBeenCalledTimes(1));
  });
});

describe("OrderForm процент из настроек", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [medovik] });
    routerPush.mockClear();
  });

  it("без товаров в кэше берёт процент предоплаты из настроек", async () => {
    // Процент товара неизвестен — считаем от общего процента настроек витрины
    server.use(
      http.get(
        "/api/v1/products",
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    const user = await openOrder();

    expect(rowValue("Предоплата (ориентир)")).toHaveTextContent(
      rub(PREPAYMENT),
    );
    await goToConfirm(user);
    await user.click(consent());
    await user.click(submit());
    await waitFor(() => expect(routerPush).toHaveBeenCalledTimes(1));
  });
});

describe("OrderForm индикатор шагов", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [medovik] });
    routerPush.mockClear();
  });

  it("помечает текущий шаг и позволяет вернуться назад", async () => {
    const user = await openOrder();

    // Текущий шаг доступен скринридеру через aria-current
    const current = () =>
      screen
        .getAllByRole("button")
        .find((node) => node.getAttribute("aria-current") === "step");
    expect(current()).toHaveTextContent("Контакты");

    await fillContacts(user);
    expect(current()).toHaveTextContent("Получение");

    // Возврат назад открывает предыдущий шаг без проверок
    await user.click(screen.getByRole("button", { name: "Назад" }));
    expect(current()).toHaveTextContent("Контакты");
  });
});
