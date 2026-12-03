import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { server } from "../../../test/mswServer";
import { MediaUploader, type DraftMedia } from "./MediaUploader";
import { renderWithProviders } from "../../../test/utils";

/** Медиа редактора товара: порядок стрелками, удаление и отсев форматов */

const media: DraftMedia[] = [
  { url: "/mock/cake-1.svg", mediaType: "PHOTO" },
  { url: "/mock/cake-2.svg", mediaType: "PHOTO" },
];

describe("MediaUploader", () => {
  it("показывает пустое состояние без медиа", () => {
    renderWithProviders(<MediaUploader value={[]} onChange={() => {}} />);
    expect(screen.getByText("Медиа пока не добавлено")).toBeInTheDocument();
    expect(screen.getByText(/Фото до 20 МБ, видео до 300 МБ/)).toBeInTheDocument();
  });

  it("меняет порядок стрелками и удаляет позицию", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithProviders(<MediaUploader value={media} onChange={onChange} />);

    // Первое медия — главное, у него недоступна кнопка «Выше»
    expect(screen.getByText("Главное")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Выше" })[0]).toBeDisabled();

    await user.click(screen.getAllByRole("button", { name: "Ниже" })[0]);
    expect(onChange).toHaveBeenCalledWith([media[1], media[0]]);

    await user.click(screen.getAllByRole("button", { name: "Удалить" })[1]);
expect(onChange).toHaveBeenCalledWith([media[0]]);
});

it("отсеивает неподдерживаемый формат файла", () => {
renderWithProviders(<MediaUploader value={[]} onChange={() => {}} />);
const input = document.querySelector('input[type="file"]') as HTMLInputElement;
const file = new File(["x"], "readme.txt", { type: "text/plain" });

fireEvent.change(input, { target: { files: [file] } });

// Ошибка показывается до обращения к хранилищу
expect(screen.getByRole("alert")).toHaveTextContent(/неподдерживаемый формат/);
});
});

const BASE = "/api/v1";

// Размер файла в jsdom считается по содержимому — подменяем его у готового File
function fileOf(name: string, type: string, size: number): File {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

const pick = (files: File[]) => {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(input, { target: { files } });
};

describe("MediaUploader загрузка файлов", () => {
  it("отсеивает фото больше лимита и видео больше своего лимита", async () => {
    renderWithProviders(<MediaUploader value={[]} onChange={() => {}} />);

    pick([fileOf("big.jpg", "image/jpeg", 21 * 1024 * 1024)]);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /больше лимита \(20 МБ\)/,
    );

    pick([fileOf("big.mp4", "video/mp4", 301 * 1024 * 1024)]);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /больше лимита \(300 МБ\)/,
    );
  });

  it("сообщает об ошибке загрузки в хранилище", async () => {
    server.use(
      http.post(`${BASE}/admin/uploads`, () =>
        HttpResponse.json({ message: "silo down" }, { status: 500 }),
      ),
    );
    renderWithProviders(<MediaUploader value={[]} onChange={() => {}} />);

    pick([new File(["x"], "cake.png", { type: "image/png" })]);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /Не удалось загрузить «cake.png»/,
    );
  });

  it("видео показывает плеером, а не картинкой", () => {
    renderWithProviders(
      <MediaUploader
        value={[{ url: "/mock/cake.mp4", mediaType: "VIDEO" }]}
        onChange={() => {}}
      />,
    );

    const video = document.querySelector("video");
    expect(video).toHaveAttribute("src", "/mock/cake.mp4");
    expect(document.querySelector("img")).toBeNull();
  });
});

describe("MediaUploader управление", () => {
  it("кнопка загрузки открывает выбор файлов", async () => {
    const user = userEvent.setup();
    const click = vi.spyOn(HTMLInputElement.prototype, "click");
    renderWithProviders(<MediaUploader value={media} onChange={() => {}} />);

    await user.click(
      screen.getByRole("button", { name: "Загрузить фото или видео" }),
    );
    expect(click).toHaveBeenCalled();
    click.mockRestore();
  });

  it("сдвигает медиа вверх и игнорирует выход за границы списка", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithProviders(<MediaUploader value={media} onChange={onChange} />);

    await user.click(screen.getAllByRole("button", { name: "Выше" })[1]);
    expect(onChange).toHaveBeenCalledWith([media[1], media[0]]);
  });

  it("пустой выбор файлов ничего не меняет", () => {
    const onChange = vi.fn();
    renderWithProviders(<MediaUploader value={media} onChange={onChange} />);

    fireEvent.change(document.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [] },
    });
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("MediaUploader защита границ", () => {
  it("сдвиг за границы списка не меняет порядок", () => {
    const onChange = vi.fn();
    renderWithProviders(<MediaUploader value={media} onChange={onChange} />);

    // Снимаем блокировку кнопки и проверяем защиту внутри move(): сдвиг
    // за границы списка не должен менять порядок
    const up = screen.getAllByRole("button", { name: "Выше" })[0] as HTMLButtonElement;
    up.disabled = false;
    up.click();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("сдвиг вниз упирается в границу, если список стал короче после рендера", () => {
    const onChange = vi.fn();
    const list: DraftMedia[] = [
      { url: "/mock/cake-1.svg", mediaType: "PHOTO" },
      { url: "/mock/cake-2.svg", mediaType: "PHOTO" },
      { url: "/mock/cake-3.svg", mediaType: "PHOTO" },
    ];
    renderWithProviders(<MediaUploader value={list} onChange={onChange} />);

    // Список укорочен уже после рендера — обработчик читает его новую длину
    list.length = 2;
    fireEvent.click(screen.getAllByRole("button", { name: "Ниже" })[1]);
    expect(onChange).not.toHaveBeenCalled();
  });
});
