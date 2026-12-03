import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AskQuestionButton } from "./AskQuestionButton";
import { useAuthStore } from "@/store/auth";
import { routerPush } from "../../../test/nextNavigation";
import { renderWithProviders } from "../../../test/utils";

/** Кнопка «Задать вопрос» на странице торта ведёт в переписку или на вход */

describe("AskQuestionButton", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, customer: null });
    routerPush.mockClear();
  });

  it("невошедшего покупателя уводит на вход с возвратом на текущую страницу", async () => {
    // Считаем, что покупатель открыл страницу торта
    window.history.pushState({}, "", "/cakes/medovik");
    const user = userEvent.setup();
    renderWithProviders(<AskQuestionButton />);

    await user.click(screen.getByRole("button", { name: "Задать вопрос" }));
    expect(routerPush).toHaveBeenCalledWith("/login?next=%2Fcakes%2Fmedovik");
  });

  it("вошедшего покупателя ведёт сразу в диалог", async () => {
    useAuthStore.setState({
      token: "mock-customer",
      customer: { id: "cust-1", email: "anna@example.com", name: null, phone: null },
    });
    const user = userEvent.setup();
    renderWithProviders(<AskQuestionButton />);

    await user.click(screen.getByRole("button", { name: "Задать вопрос" }));
expect(routerPush).toHaveBeenCalledWith("/chat");
});
});

describe("AskQuestionButton возврат и явный путь", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, customer: null });
    routerPush.mockClear();
  });

  it("уводит на явно заданный путь возврата", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AskQuestionButton nextPath="/cakes/napoleon" />);

    await user.click(screen.getByRole("button", { name: "Задать вопрос" }));
    expect(routerPush).toHaveBeenCalledWith(
      "/login?next=%2Fcakes%2Fnapoleon",
    );
  });
});

describe("AskQuestionButton до гиддратации", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, customer: null });
    routerPush.mockClear();
  });

  it("до гидтратации стора клик ничего не делает", async () => {
    // Стор ещё не восстановился из localStorage — переход не выбираем.
    // Кнопка в состоянии загрузки блокирует клик, поэтому её тоже подменяем.
    vi.doMock("@/hooks/useCustomerAuth", () => ({
      useCustomerAuth: () => ({ isAuthenticated: false, hydrated: false }),
    }));
    vi.doMock("@/components/ui/Button", () => ({
      Button: ({ children, ...props }: { children?: unknown }) => (
        <button type="button" {...props}>
          {children as never}
        </button>
      ),
    }));
    vi.resetModules();
    try {
      const { AskQuestionButton: Question } = await import("./AskQuestionButton");
      renderWithProviders(<Question />);

      fireEvent.click(screen.getByRole("button", { name: "Задать вопрос" }));
      expect(routerPush).not.toHaveBeenCalled();
    } finally {
      vi.doUnmock("@/hooks/useCustomerAuth");
      vi.doUnmock("@/components/ui/Button");
      vi.resetModules();
    }
  });
});

describe("AskQuestionButton без window", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, customer: null });
    routerPush.mockClear();
  });

  it("без window возвращает на корень сайта", async () => {
    // Окна нет на сервере — возврат считаем от корня. Компонент смонтирован
    // заранее: без DOM его не отрендерить, поэтому прячем окно перед кликом.
    renderWithProviders(<AskQuestionButton />);
    vi.stubGlobal("window", undefined);
    try {
      fireEvent.click(screen.getByRole("button", { name: "Задать вопрос" }));
      expect(routerPush).toHaveBeenCalledWith("/login?next=%2F");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
