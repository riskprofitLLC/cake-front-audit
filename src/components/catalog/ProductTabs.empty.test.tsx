import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProductTabs } from "./ProductTabs";
import { renderWithProviders } from "../../../test/utils";

/** Табы товара: пустой список не ломает разметку */

describe("ProductTabs без пунктов", () => {
  it("без табов не рисует панель содержимого", () => {
    renderWithProviders(<ProductTabs items={[]} />);

    // Список остаётся пустым, а панели нет — выбирать нечего
    expect(screen.getByRole("tablist")).toBeEmptyDOMElement();
    expect(screen.queryByRole("tabpanel")).toBeNull();
  });
});