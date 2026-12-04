import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OrderDetailsDrawer } from "./OrderDetailsDrawer";
import { mockAdminOrders } from "@/lib/mock/fixtures";
import { renderWithProviders } from "../../../test/utils";

/** Прикрепление фото к заявке: одна загрузка файла и открытие выбора файла */

// Мультипарт в jsdom не долетает до MSW (FormData узла и браузера разные),
// поэтому слой загрузки подменяем и проверяем поведение самого drawer'а.
const uploads = vi.hoisted(() => ({
  file: vi.fn(),
  attach: vi.fn(),
}));

vi.mock("./queries", () => ({
  useUploadFile: () => ({ mutateAsync: uploads.file, isPending: false }),
  useAttachOrderPhoto: () => ({ mutateAsync: uploads.attach, isPending: false }),
  // Статус в деталях заявки меняется тем же хуком, что и в таблице
  useUpdateOrderStatus: () => ({ mutate: vi.fn(), isPending: false }),
}));

// Контракт: POST /admin/orders/:id/photos принимает сам файл, поэтому
// предварительная загрузка в /admin/uploads не нужна и не выполняется.

const order = mockAdminOrders[0];

describe("OrderDetailsDrawer фото", () => {
  beforeEach(() => {
    uploads.file.mockClear();
    uploads.attach.mockClear();
  });

  it("прикрепляет файл к заявке одной загрузкой", async () => {
    uploads.file.mockResolvedValue({ url: "/mock/order-1.svg" });
    uploads.attach.mockResolvedValue({ url: "/mock/order-1.svg" });
    renderWithProviders(<OrderDetailsDrawer order={order} onClose={() => {}} />);

    fireEvent.change(
      document.querySelector('input[type="file"]') as HTMLInputElement,
      { target: { files: [new File(["x"], "cake.jpg", { type: "image/jpeg" })] } },
    );

    expect(await screen.findByText("Фото прикреплено к заявке")).toBeInTheDocument();
    expect(uploads.file).not.toHaveBeenCalled();
    expect(uploads.attach).toHaveBeenCalledTimes(1);
    expect(uploads.attach).toHaveBeenCalledWith({
      orderId: order.id,
      file: expect.any(File),
    });
  });

  it("кнопка прикрепления открывает выбор файла", async () => {
    const click = vi.spyOn(HTMLInputElement.prototype, "click");
    renderWithProviders(<OrderDetailsDrawer order={order} onClose={() => {}} />);

    screen.getByRole("button", { name: "Прикрепить фото" }).click();
    expect(click).toHaveBeenCalled();
    click.mockRestore();
  });

  it("выбор без файла ничего не делает", async () => {
    renderWithProviders(<OrderDetailsDrawer order={order} onClose={() => {}} />);

    fireEvent.change(
      document.querySelector('input[type="file"]') as HTMLInputElement,
      { target: { files: [] } },
    );
    await waitFor(() => expect(uploads.attach).not.toHaveBeenCalled());
  });
});
