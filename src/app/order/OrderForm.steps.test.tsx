import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { OrderForm } from "./OrderForm";
import { mockSettings } from "@/lib/mock/fixtures";
import { useCartStore, type CartItem } from "@/store/cart";
import { server } from "../../../test/mswServer";
import { routerPush } from "../../../test/nextNavigation";
import { renderWithProviders } from "../../../test/utils";

/** Чекаут: прыжок к шагу с ошибкой валидации и состояние загрузки интервалов */

const medovik: CartItem = {
  productId: "aaaaaaaa-aaaa-4aaa-8aaa-000000000001",
  slug: "medovik",
  title: "Медовик классический",
  pricePerKg: "2200.00",
  weightKg: 2,
};

const rowValue = (label: string) =>
  screen.getByText(label).parentElement?.querySelector("dd") as HTMLElement;
const nextStep = () => screen.getByRole("button", { name: "Далее" });
const submit = () => screen.getByRole("button", { name: "Отправить заявку" });

async function openOrder() {
  const user = userEvent.setup();
  renderWithProviders(<OrderForm />);
  await waitFor(() =>
    expect(rowValue("Итого")).toHaveTextContent(/4\s?700/),
  );
  return user;
}

async function goToConfirm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/^Имя/), "Анна");
  await user.type(screen.getByLabelText(/^Телефон/), "+7 916 555-11-22");
  await user.type(screen.getByLabelText(/^Email/), "anna@example.com");
  await user.click(nextStep());
  // Курьер требует адрес — без него шаг «Получение» не пройти
  await user.type(screen.getByLabelText(/^Адрес доставки/), "Москва, Тверская");
  await user.click(nextStep());
  await user.click(nextStep());
}

describe("OrderForm шаги и настройки", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [medovik] });
    routerPush.mockClear();
  });

  it("неотправленная форма без согласия возвращает на шаг с ошибкой", async () => {
    const user = await openOrder();
    await goToConfirm(user);

    // Согласие не дано — отправка упирается в валидацию шага подтверждения
    await user.click(submit());

    expect(
      await screen.findByText("Требуется согласие на обработку данных"),
    ).toBeInTheDocument();
    // Остаёмся на шаге подтверждения, заявка не ушла
    expect(screen.getByLabelText("Надпись на торте")).toBeInTheDocument();
    expect(routerPush).not.toHaveBeenCalled();
    expect(useCartStore.getState().items).toHaveLength(1);
  });

  it("показывает загрузку интервалов доставки, пока настройки не пришли", async () => {
    // Настройки витрины отвечаем только по команде теста — шаг «Дата и время»
    // успевает отрисоваться в состоянии ожидания
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.get("/api/v1/settings/public", async () => {
        await gate;
        return HttpResponse.json(mockSettings);
      }),
    );

    const user = userEvent.setup();
    renderWithProviders(<OrderForm />);
    await user.type(screen.getByLabelText(/^Имя/), "Анна");
    await user.type(screen.getByLabelText(/^Телефон/), "+7 916 555-11-22");
    await user.type(screen.getByLabelText(/^Email/), "anna@example.com");
    await user.click(nextStep());
    await user.type(screen.getByLabelText(/^Адрес доставки/), "Москва, Тверская");
    await user.click(nextStep());
    await user.click(nextStep());

    // Интервалы ещё грузятся — форма это честно показывает
    expect(screen.getByText("Загружаем интервалы…")).toBeInTheDocument();

    release();
    // После ответа подставляется первый интервал из настроек
    await waitFor(() =>
      expect(screen.getByRole("radio", { name: "10–12" })).toBeChecked(),
    );
  });
});

describe("OrderForm навигация по шагам", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [medovik] });
    routerPush.mockClear();
  });

  it("индикатор шагов возвращает на пройденный шаг", async () => {
    const user = await openOrder();
    await goToConfirm(user);

    // Возврат к шагу «Получение» через индикатор
    // Номер шага в индикаторе декоративный — доступное имя сам текст шага
    await user.click(screen.getByRole("button", { name: "Получение" }));
    expect(screen.getByLabelText(/^Адрес доставки/)).toBeInTheDocument();

    // Мобильная кнопка «Далее» ведёт на шаг «Дата и время»
    await user.click(
      screen.getByRole("button", { name: "Следующий шаг чекаута" }),
    );
    // На шаге «Дата и время» появляется календарь заявки
    expect(
      screen.getByRole("button", { name: "Следующий месяц" }),
    ).toBeInTheDocument();
  });
});
