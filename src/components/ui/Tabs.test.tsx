import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Tabs, type TabItem } from "./Tabs";

function Harness() {
  const [value, setValue] = useState("new");
  return (
    <Tabs
      value={value}
      onChange={setValue}
      items={[
        { value: "new", label: "Новые", count: 2 },
        { value: "done", label: "Выполненные" },
      ]}
    />
  );
}

describe("Tabs", () => {
  it("активный таб доступен с клавиатуры, остальные выключены из Tab-порядка", () => {
    render(<Harness />);
    expect(screen.getByRole("tab", { name: /Новые/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: /Выполненные/ })).toHaveAttribute(
      "tabindex",
      "-1",
    );
  });

  it("стрелки переключают таб и уносят фокус", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("tab", { name: /Новые/ }));
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: /Выполненные/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: /Выполненные/ })).toHaveFocus();
  });

  it("стрелка не переключает таб, если следующего элемента нет", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
// дырка в массиве вместо соседнего таба — move уходит в ранний возврат
    const items = new Array<TabItem>(2);
    items[0] = { value: "new", label: "Новые" };
    render(<Tabs value="new" onChange={onChange} items={items} />);
    await user.click(screen.getByRole("tab", { name: /Новые/ }));
    onChange.mockClear();
    await user.keyboard("{ArrowLeft}");
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole("tab", { name: /Новые/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });
});
