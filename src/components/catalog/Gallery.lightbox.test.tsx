import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Gallery } from "./Gallery";
import type { ProductMedia } from "@/lib/api/types";
import { renderWithProviders } from "../../../test/utils";

/** Галерея: полноэкранный просмотр закрывается обратно */

const media: ProductMedia[] = [
  { id: "m-1", url: "/mock/cake-1.svg", mediaType: "PHOTO", sortOrder: 1 },
  { id: "m-2", url: "/mock/cake-2.svg", mediaType: "PHOTO", sortOrder: 2 },
];

describe("Gallery полноэкранный просмотр", () => {
  it("закрывает фото по кнопке и по Escape", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Gallery media={media} />);

    await user.click(
      screen.getByRole("button", { name: "Открыть фото на весь экран" }),
    );
    expect(
      await screen.findByRole("dialog", { name: "Фото товара" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Закрыть" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Фото товара" })).toBeNull(),
    );

    // Повторное открытие и закрытие с клавиатуры
    await user.click(
      screen.getByRole("button", { name: "Открыть фото на весь экран" }),
    );
    expect(
      await screen.findByRole("dialog", { name: "Фото товара" }),
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Фото товара" })).toBeNull(),
    );
  });
});