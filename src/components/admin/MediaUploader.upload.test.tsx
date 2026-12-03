import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MediaUploader, type DraftMedia } from "./MediaUploader";
import { renderWithProviders } from "../../../test/utils";

/** Загрузка медиа в редакторе: ответ хранилища и сбой выгрузки */

// Мультипарт в jsdom не долетает до MSW (FormData узла и браузера разные),
// поэтому слой загрузки подменяем и проверяем поведение самого компонента.
const upload = vi.hoisted(() => ({
  handler: vi.fn(),
}));

vi.mock("./queries", () => ({
  useUploadFile: () => ({
    mutateAsync: (file: File) => upload.handler(file),
    isPending: false,
  }),
}));

const media: DraftMedia[] = [{ url: "/mock/cake-1.svg", mediaType: "PHOTO" }];

const pick = (files: File[]) => {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(input, { target: { files } });
};

describe("MediaUploader загрузка", () => {
  it("добавляет загруженное фото к списку и сообщает об этом", async () => {
    upload.handler.mockResolvedValue({
      url: "/mock/cake-2.svg",
      mediaType: "PHOTO",
    });
    const onChange = vi.fn();
    renderWithProviders(<MediaUploader value={media} onChange={onChange} />);

    pick([new File(["x"], "cake.jpg", { type: "image/jpeg" })]);

    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith([
        ...media,
        { url: "/mock/cake-2.svg", mediaType: "PHOTO" },
      ]),
    );
    expect(await screen.findByText("Медиа загружено")).toBeInTheDocument();
  });

  it("видео сохраняется с типом VIDEO", async () => {
    upload.handler.mockResolvedValue({
      url: "/mock/cake.mp4",
      mediaType: "VIDEO",
    });
    const onChange = vi.fn();
    renderWithProviders(<MediaUploader value={[]} onChange={onChange} />);

    pick([new File(["x"], "cake.mp4", { type: "video/mp4" })]);
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith([
        { url: "/mock/cake.mp4", mediaType: "VIDEO" },
      ]),
    );
  });

  it("сбой хранилища показывает ошибку и не отдаёт медиа", async () => {
    upload.handler.mockRejectedValue(new Error("silo down"));
    const onChange = vi.fn();
    renderWithProviders(<MediaUploader value={media} onChange={onChange} />);

    pick([new File(["x"], "cake.png", { type: "image/png" })]);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /Не удалось загрузить «cake.png»/,
    );
    expect(onChange).not.toHaveBeenCalled();
  });
});
