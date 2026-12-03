import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SearchInput } from "./SearchInput";
import { renderWithProviders } from "../../../test/utils";

/** Поиск по каталогу: ввод значения и кнопка очистки */

describe("SearchInput", () => {
  it("без значения не показывает кнопку очистки", () => {
    renderWithProviders(<SearchInput value="" onChange={() => {}} />);
    expect(screen.queryByRole("button", { name: "Очистить поиск" })).toBeNull();
  });

  it("кнопка очистки сбрасывает значение", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithProviders(<SearchInput value="медовик" onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: "Очистить поиск" }));
    expect(onChange).toHaveBeenCalledWith("");
  });
});
