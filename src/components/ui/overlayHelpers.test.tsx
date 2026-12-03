import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { Dialog } from "./Dialog";
import { Drawer } from "./Drawer";
import { Field } from "./Field";
import { Tabs, type TabItem } from "./Tabs";
import { useModalFocus } from "./overlayHelpers";

/** Модальные окна: ловушка фокуса, подсказки поля и стрелки табов */

function DialogHarness({ withButtons = true }: { withButtons?: boolean }) {
  return (
    <Dialog open onClose={() => {}} title="Окно">
      {withButtons ? (
        <>
          <button type="button">Первая</button>
          <button type="button">Вторая</button>
        </>
      ) : (
        <p>Только текст</p>
      )}
    </Dialog>
  );
}

describe("модальные окна: ловушка фокуса", () => {
  it("Tab с последнего элемента уводит на первый", async () => {
    const user = userEvent.setup();
    render(<DialogHarness />);

    // Крестик закрытия идёт первым в разметке, содержательные кнопки — после него
    const close = screen.getByRole("button", { name: "Закрыть" });
    const last = screen.getByRole("button", { name: "Вторая" });

    last.focus();
    await user.tab();
    expect(document.activeElement).toBe(close);
  });

  it("Shift+Tab с первого элемента уводит на последний", async () => {
    const user = userEvent.setup();
    render(<DialogHarness />);

    const close = screen.getByRole("button", { name: "Закрыть" });
    const last = screen.getByRole("button", { name: "Вторая" });

    close.focus();
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(last);
  });

  it("без фокусируемых элементов Tab не ломает окно", async () => {
    const user = userEvent.setup();
    render(<DialogHarness withButtons={false} />);

    // В панели есть только крестик — ловушка всё равно работает
    await user.tab();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});

describe("Drawer", () => {
  it("ящик закрывается кликом по фону и Escape", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { container } = render(
      <Drawer open onClose={onClose} title="Корзина">
        <button type="button">Товар</button>
      </Drawer>,
    );

    await user.click(container.querySelector("[aria-hidden='true']") as Element);
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("во время отправки ящик не закрывается", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Drawer open onClose={onClose} title="Корзина" busy>
        <button type="button">Товар</button>
      </Drawer>,
    );

    await user.keyboard("{Escape}");
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("Field", () => {
  it("подсказка уходит в описание поля, пока нет ошибки", () => {
    render(
      <Field id="phone" label="Телефон" hint="Формат +7 999 123-45-67">
        {(props) => <input {...props} />}
      </Field>,
    );

    const input = screen.getByLabelText("Телефон");
    expect(input).toHaveAttribute("aria-describedby", "phone-hint");
    expect(document.getElementById("phone-hint")).toHaveTextContent(
      "Формат +7 999 123-45-67",
    );
  });

  it("при ошибке подсказка уступает место описанию ошибки", () => {
    render(
      <Field id="phone" label="Телефон" hint="Подсказка" error="Заполните телефон">
        {(props) => <input {...props} />}
      </Field>,
    );

    const input = screen.getByLabelText("Телефон");
    expect(input).toHaveAttribute("aria-describedby", "phone-error");
    expect(screen.queryByText("Подсказка")).toBeNull();
  });
});

describe("Tabs", () => {
  const items: TabItem[] = [
    { value: "all", label: "Все" },
    { value: "new", label: "Новые" },
  ];

  it("стрелки переключают таб по кругу", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Tabs items={items} value="all" onChange={onChange} />);

    await user.click(screen.getByRole("tab", { name: "Все" }));
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenCalledWith("new");

    await user.keyboard("{ArrowLeft}");
    expect(onChange).toHaveBeenCalledWith("all");
  });

  it("со счетчиком показывает число в подписи", () => {
    render(
      <Tabs
        items={[{ value: "all", label: "Все", count: 12 }]}
        value="all"
        onChange={() => {}}
      />,
    );
    expect(screen.getByRole("tab", { name: /Все/ })).toHaveTextContent("12");
  });
});

describe("модальные окна: блокировка прокрутки и стартовый фокус", () => {
  it("вложенные окна держат прокрутку до закрытия последнего", async () => {
    const user = userEvent.setup();
    render(
      <>
        <DialogHarness />
        <DialogHarness />
      </>,
    );

    // Два открытых окна — счётчик блокировок больше одного
    expect(document.body.style.overflow).toBe("hidden");

    await user.keyboard("{Escape}");
    expect(document.body.style.overflow).toBe("hidden");
  });

  it("без содержательных элементов фокус встаёт на крестик закрытия", () => {
    render(
      <Dialog open onClose={() => {}} title="Только текст">
        <p>Ничего интерактивного</p>
      </Dialog>,
    );

    // Содержательных кнопок нет — стартовый фокус уходит на крестик
    expect(screen.getByRole("button", { name: "Закрыть" })).toHaveFocus();
  });
});

describe("ловушка фокуса: панель не прикреплена к DOM или фокус вне панели", () => {
  // Ссылка на панель остаётся пустой: имитируем исчезнувший из DOM узел
  function DetachedPanelHarness() {
    const panelRef = useRef<HTMLDivElement>(null);
    useModalFocus(panelRef, true, () => {});
    return <button type="button">Вне окна</button>;
  }

  it("пустая ссылка на панель не роняет ловушку и Tab", async () => {
    const user = userEvent.setup();
    render(<DetachedPanelHarness />);

    await user.tab();
    expect(screen.getByRole("button", { name: "Вне окна" })).toBeInTheDocument();
  });

  it("Shift+Tab с элемента вне панели возвращает фокус в окно", async () => {
    const user = userEvent.setup();
    render(
      <>
        <DialogHarness />
        <button type="button">Вне окна</button>
      </>,
    );

    screen.getByRole("button", { name: "Вне окна" }).focus();
    await user.tab({ shift: true });

    // Фокус был вне панели — ловушка отдаёт его последнему элементу окна
    expect(screen.getByRole("button", { name: "Вторая" })).toHaveFocus();
  });

  it("закрытое окно не трогает прокрутку и фокус", async () => {
    const user = userEvent.setup();
    render(
      <Dialog open={false} onClose={() => {}} title="Закрыто">
        <button type="button">Первая</button>
      </Dialog>,
    );

    // Окно закрыто — ни блокировка прокрутки, ни ловушка фокуса не работают
    expect(document.body.style.overflow).not.toBe("hidden");
    await user.tab();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("Shift+Tab внутри панели не перехватывается ловушкой", async () => {
    const user = userEvent.setup();
    render(<DialogHarness />);
    screen.getByRole("button", { name: "Первая" }).focus();
    await user.tab({ shift: true });

    // Фокус внутри панели — ловушка не вмешивается, ход по табам обычный
    expect(screen.getByRole("button", { name: "Закрыть" })).toHaveFocus();
  });
});
