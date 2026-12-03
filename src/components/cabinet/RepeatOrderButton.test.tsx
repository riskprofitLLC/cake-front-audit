import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { server } from "../../../test/mswServer";
import { RepeatOrderButton } from "./RepeatOrderButton";
import { api } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth";
import { useCartStore } from "@/store/cart";
import { routerPush } from "../../../test/nextNavigation";
import { renderWithProviders } from "../../../test/utils";

/** «Заказать снова»: состав прошлой заявки в корзину и переход к оформлению */

describe("RepeatOrderButton", () => {
  beforeEach(async () => {
    // Токен покупателя берём у мока по коду на email — его же ждут ручки кабинета
    const { data } = await api.post<{
      accessToken: string;
      customer: { id: string; email: string; name: string | null; phone: string | null };
    }>("/auth/customer/verify-code", { email: "anna@example.com", code: "123456" });
    useAuthStore.setState({ token: data.accessToken, customer: data.customer });
    useCartStore.setState({ items: [] });
    routerPush.mockClear();
  });

  it("складывает состав заявки в корзину и ведёт к оформлению", async () => {
    const user = userEvent.setup();
    renderWithProviders(<RepeatOrderButton orderId="o-1001" orderNumber={1001} />);

    await user.click(screen.getByRole("button", { name: "Заказать снова" }));

    // Позиция из фикстур мока: карточка товара подставлена из каталога
    await waitFor(() => expect(useCartStore.getState().items).toHaveLength(1));
    const [item] = useCartStore.getState().items;
    expect(item.title).toBe("Медовик классический");
    expect(item.slug).toBe("medovik");
    expect(item.pricePerKg).toBe("2200.00");
    expect(item.weightKg).toBe(2);

    expect(await screen.findByText(/Состав заявки №1001 в корзине/)).toBeInTheDocument();
    await waitFor(() => expect(routerPush).toHaveBeenCalledWith("/order"));
  });

  it("без каталога подставляет минимум данных о товаре", async () => {
    server.use(
      http.get("/api/v1/products", () =>
        HttpResponse.json({ message: "catalog down" }, { status: 500 }),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<RepeatOrderButton orderId="o-1001" orderNumber={1001} />);

    await user.click(screen.getByRole("button", { name: "Заказать снова" }));

    await waitFor(() => expect(useCartStore.getState().items).toHaveLength(1));
    const [item] = useCartStore.getState().items;
    expect(item.title).toBe("Торт из заявки №1001");
    expect(item.slug).toBe("");
    expect(item.pricePerKg).toBe("");
    await waitFor(() => expect(routerPush).toHaveBeenCalledWith("/order"));
  });

  it("пустой состав заявки не добавляет ничего в корзину", async () => {
    server.use(
      http.post("/api/v1/orders/my/:id/repeat", () => HttpResponse.json({ items: [] })),
    );
    const user = userEvent.setup();
    renderWithProviders(<RepeatOrderButton orderId="o-1001" orderNumber={1001} />);

    await user.click(screen.getByRole("button", { name: "Заказать снова" }));

    expect(await screen.findByText(/В этой заявке нечего повторить/)).toBeInTheDocument();
    expect(useCartStore.getState().items).toHaveLength(0);
    expect(routerPush).not.toHaveBeenCalled();
  });

  it("ответ без составов не добавляет ничего в корзину", async () => {
    // Мок без полей items: подставляем пустые списки и ничего не кладём в корзину
    server.use(
      http.post("/api/v1/orders/my/:id/repeat", () => HttpResponse.json({})),
      http.get("/api/v1/products", () => HttpResponse.json({})),
    );
    const user = userEvent.setup();
    renderWithProviders(<RepeatOrderButton orderId="o-1001" orderNumber={1001} />);

    await user.click(screen.getByRole("button", { name: "Заказать снова" }));

    expect(await screen.findByText(/В этой заявке нечего повторить/)).toBeInTheDocument();
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("ошибка повтора показывается тостом и не трогает корзину", async () => {
    server.use(
      http.post("/api/v1/orders/my/:id/repeat", () =>
        HttpResponse.json({ statusCode: 404, message: "Order not found" }, { status: 404 }),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<RepeatOrderButton orderId="o-9999" orderNumber={9999} />);

    await user.click(screen.getByRole("button", { name: "Заказать снова" }));

    expect(await screen.findByText(/Order not found/)).toBeInTheDocument();
    expect(useCartStore.getState().items).toHaveLength(0);
    expect(routerPush).not.toHaveBeenCalled();
  });
});