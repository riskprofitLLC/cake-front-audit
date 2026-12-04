import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminLayout from "./layout";
import { useSellerAuthStore } from "@/store/sellerAuth";
import { server } from "../../../test/mswServer";

/** Защищённый лейаут кабинета: редирект без сессии, оболочка и выход продавца */

// Свой слепок next/navigation: путь раздела задаём прямо в тесте
const navigation = vi.hoisted(() => ({
  path: "/admin",
  push: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: navigation.push,
    replace: navigation.replace,
    back: vi.fn(),
    prefetch: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => navigation.path,
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({}),
  redirect: vi.fn(),
  notFound: vi.fn(),
}));

function signIn() {
  useSellerAuthStore.setState({
    token: "mock-seller-token",
    user: { id: "u-1", name: "Ирина", role: "SELLER" },
  });
}

beforeEach(() => {
  navigation.path = "/admin";
  navigation.replace.mockClear();
});

describe("AdminLayout без сессии", () => {
  it("уводит на вход и не показывает оболочку кабинета", () => {
    render(
      <AdminLayout>
        <p>Содержимое раздела</p>
      </AdminLayout>,
    );

    expect(screen.getByText("Загрузка кабинета…")).toBeInTheDocument();
    expect(screen.queryByText("Содержимое раздела")).not.toBeInTheDocument();
    expect(navigation.replace).toHaveBeenCalledWith("/admin/login");
  });

  it("на странице входа отдаёт детей без оболочки и без редиректа", () => {
    navigation.path = "/admin/login";

    render(
      <AdminLayout>
        <p>Форма входа</p>
      </AdminLayout>,
    );

    expect(screen.getByText("Форма входа")).toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(navigation.replace).not.toHaveBeenCalled();
  });
});

describe("AdminLayout с сессией", () => {
  beforeEach(signIn);

  it("показывает заголовок раздела и его содержимое", () => {
    render(
      <AdminLayout>
        <p>Сводка заявок</p>
      </AdminLayout>,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Заявки" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Сводка заявок")).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Разделы кабинета" }),
    ).toBeInTheDocument();
  });

  it("подставляет заголовок выбранного раздела", () => {
    navigation.path = "/admin/settings";

    render(
      <AdminLayout>
        <p>Форма настроек</p>
      </AdminLayout>,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Настройки" }),
    ).toBeInTheDocument();
  });

  it("отмечает активный раздел в меню", () => {
    navigation.path = "/admin/products";

    render(
      <AdminLayout>
        <p>Товары</p>
      </AdminLayout>,
    );

    const active = screen
      .getAllByRole("link")
      .find((link) => link.textContent?.includes("Товары"));
    expect(active).toHaveAttribute("aria-current", "page");
  });

  it("закрывает мобильное меню по Esc и по клику вне панели", async () => {
    const user = userEvent.setup();
    render(
      <AdminLayout>
        <p>Заявки</p>
      </AdminLayout>,
    );

    await user.click(
      screen.getByRole("button", { name: "Открыть меню кабинета" }),
    );
    const panel = document.getElementById("admin-mobile-menu")!;
    expect(panel).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(
      document.getElementById("admin-mobile-menu"),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Открыть меню кабинета" }),
    );
    await user.click(document.querySelector(".bg-ink-900\\/40")!);
    expect(
      document.getElementById("admin-mobile-menu"),
    ).not.toBeInTheDocument();
  });

  it("выход закрывает сессию и возвращает на страницу входа", async () => {
    const user = userEvent.setup();
    render(
      <AdminLayout>
        <p>Заявки</p>
      </AdminLayout>,
    );

    await user.click(screen.getByRole("button", { name: "Выйти" }));

    // Выход сходит на /auth/logout и только потом закрывает сессию
    await waitFor(() =>
      expect(navigation.replace).toHaveBeenCalledWith("/admin/login"),
    );
    expect(useSellerAuthStore.getState().token).toBeNull();
  });
});

describe("AdminLayout граничные случаи", () => {
  beforeEach(signIn);

  it("смена раздела закрывает мобильное меню", async () => {
    const user = userEvent.setup();
    const view = render(
      <AdminLayout>
        <p>Заявки</p>
      </AdminLayout>,
    );
    await user.click(
      screen.getByRole("button", { name: "Открыть меню кабинета" }),
    );
    expect(document.getElementById("admin-mobile-menu")).toBeInTheDocument();

    navigation.path = "/admin/reviews";
    await act(async () => {
      view.rerender(
        <AdminLayout>
          <p>Отзывы</p>
        </AdminLayout>,
      );
    });

    expect(
      document.getElementById("admin-mobile-menu"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Отзывы" }),
    ).toBeInTheDocument();
  });

  it("закрывает сессию даже если запрос выхода не прошёл", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(
        "/api/v1/auth/logout",
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    render(
      <AdminLayout>
        <p>Заявки</p>
      </AdminLayout>,
    );
    await user.click(screen.getByRole("button", { name: "Выйти" }));

    await waitFor(() =>
      expect(navigation.replace).toHaveBeenCalledWith("/admin/login"),
    );
    expect(useSellerAuthStore.getState().token).toBeNull();
  });
});

describe("AdminLayout данные продавца", () => {
  beforeEach(signIn);

  it("подставляет владельца, если в сессии нет имени", () => {
    useSellerAuthStore.setState({ token: "mock-seller-token", user: null });

    render(
      <AdminLayout>
        <p>Заявки</p>
      </AdminLayout>,
    );

    expect(screen.getAllByText("Владелец").length).toBeGreaterThan(0);
  });

  it("выходит из мобильного меню кабинета", async () => {
    const user = userEvent.setup();
    render(
      <AdminLayout>
        <p>Заявки</p>
      </AdminLayout>,
    );
    await user.click(
      screen.getByRole("button", { name: "Открыть меню кабинета" }),
    );

    const panel = document.getElementById("admin-mobile-menu")!;
    await user.click(within(panel).getByRole("button", { name: "Выйти" }));

    await waitFor(() =>
      expect(navigation.replace).toHaveBeenCalledWith("/admin/login"),
    );
  });
});

describe("AdminLayout мобильное меню: фокус и прокрутка", () => {
  beforeEach(signIn);

  it("блокирует прокрутку страницы под панелью", async () => {
    const user = userEvent.setup();
    render(
      <AdminLayout>
        <p>Заявки</p>
      </AdminLayout>,
    );

    await user.click(
      screen.getByRole("button", { name: "Открыть меню кабинета" }),
    );
    expect(document.body.style.overflow).toBe("hidden");

    await user.keyboard("{Escape}");
    expect(document.body.style.overflow).not.toBe("hidden");
  });

  it("держит Tab внутри панели и возвращает фокус на кнопку открытия", async () => {
    const user = userEvent.setup();
    render(
      <AdminLayout>
        <p>Заявки</p>
      </AdminLayout>,
    );

    const trigger = screen.getByRole("button", {
      name: "Открыть меню кабинета",
    });
    await user.click(trigger);

    const panel = document.getElementById("admin-mobile-menu")!;
    // Двадцать шагов Tab не должны вывести фокус за пределы панели
    for (let step = 0; step < 20; step += 1) {
      await user.tab();
      expect(panel.contains(document.activeElement)).toBe(true);
    }

    await user.keyboard("{Escape}");
    expect(trigger).toHaveFocus();
  });
});

describe("AdminLayout разделы кабинета", () => {
  beforeEach(signIn);

  it("показывает заголовок категорий", () => {
    navigation.path = "/admin/categories";

    render(
      <AdminLayout>
        <p>Категории</p>
      </AdminLayout>,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Категории" }),
    ).toBeInTheDocument();
  });

  it("показывает заголовок переписки", () => {
    navigation.path = "/admin/chats";

    render(
      <AdminLayout>
        <p>Переписка</p>
      </AdminLayout>,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Переписка" }),
    ).toBeInTheDocument();
  });

  it("в мобильном меню без имени в сессии показывает владельца", async () => {
    const user = userEvent.setup();
    useSellerAuthStore.setState({ token: "mock-seller-token", user: null });

    render(
      <AdminLayout>
        <p>Заявки</p>
      </AdminLayout>,
    );
    await user.click(
      screen.getByRole("button", { name: "Открыть меню кабинета" }),
    );

    const panel = document.getElementById("admin-mobile-menu")!;
    expect(within(panel).getByText("Владелец")).toBeInTheDocument();

    await user.click(
      within(panel).getByRole("button", { name: "Закрыть меню кабинета" }),
    );
    expect(
      document.getElementById("admin-mobile-menu"),
    ).not.toBeInTheDocument();
  });
});
