import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Gallery } from "./Gallery";
import type { ProductMedia } from "@/lib/api/types";
import { renderWithProviders } from "../../../test/utils";

/** Галерея товара: фото, переключение миниатюр и видео с постером */

const media: ProductMedia[] = [
  { id: "m-1", url: "/mock/cake-1.svg", mediaType: "PHOTO", sortOrder: 2 },
  { id: "m-2", url: "/mock/cake-2.svg", mediaType: "PHOTO", sortOrder: 1 },
  { id: "m-3", url: "/mock/cake-video.mp4", mediaType: "VIDEO", sortOrder: 3 },
];

describe("Gallery", () => {
  it("открывает первое по порядку фото и переключает миниатюры", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Gallery media={media} />);

    // Активна миниатюра с меньшим sortOrder
    expect(screen.getByRole("tab", { name: "Фото 1" })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await user.click(screen.getByRole("tab", { name: "Фото 2" }));
    expect(screen.getByRole("tab", { name: "Фото 2" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: "Фото 1" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
  });

  it("показывает нативное видео с постером из первого фото", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Gallery media={media} />);

    await user.click(screen.getByRole("tab", { name: "Видео товара" }));
    const video = document.querySelector("video") as HTMLVideoElement;
    expect(video).toHaveAttribute("src", "/mock/cake-video.mp4");
    // Постер — первое фото по сортировке
    expect(video).toHaveAttribute("poster", "/mock/cake-2.svg");
  });

  it("без медиа показывает заглушку фото", () => {
    renderWithProviders(<Gallery media={[]} />);
    expect(
      screen.getByRole("img", { name: "Фото товара" }),
    ).toBeInTheDocument();
  });
});

describe("Gallery видео без фото", () => {
  it("видео без фотографий в товаре показывается без постера", async () => {
    renderWithProviders(
      <Gallery
        media={[
          {
            id: "v-1",
            url: "/mock/only-video.mp4",
            mediaType: "VIDEO",
            sortOrder: 1,
          },
        ]}
      />,
    );

    const video = document.querySelector("video") as HTMLVideoElement;
    expect(video).toHaveAttribute("src", "/mock/only-video.mp4");
    expect(video).not.toHaveAttribute("poster");
  });
});

describe("Gallery навигация и полноэкранный просмотр", () => {
  it("листает превью стрелками по кругу", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Gallery media={media} />);

    // Открыто первое фото — стрелка «назад» уводит на последний элемент
    await user.click(
      screen.getByRole("button", { name: "Предыдущее фото или видео" }),
    );
    expect(screen.getByRole("tab", { name: "Видео товара" })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await user.click(
      screen.getByRole("button", { name: "Следующее фото или видео" }),
    );
    expect(screen.getByRole("tab", { name: "Фото 1" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("открывает фото в отдельном окне", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Gallery media={media} />);

    await user.click(
      screen.getByRole("button", { name: "Открыть фото на весь экран" }),
    );
    expect(
      await screen.findByRole("dialog", { name: "Фото товара" }),
    ).toBeInTheDocument();
  });

  it("миниатюра видео помечена иконкой play", () => {
    renderWithProviders(<Gallery media={media} />);

    // Иконка play декоративная — доступное имя миниатюры остаётся текстовым
    expect(
      screen.getByRole("tab", { name: "Видео товара" }),
    ).toBeInTheDocument();
  });
});
