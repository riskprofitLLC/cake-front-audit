"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { getApiErrorMessage } from "@/lib/api/client";
import type { Page, ProductCard } from "@/lib/api/types";
import { cabinetGet, cabinetPost } from "@/lib/api/http";
import { useCartStore } from "@/store/cart";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

interface RepeatItem {
  productId: string;
  weightKg: string;
}

/** «Заказать снова»: состав прошлой заявки в корзину и переход к оформлению */
export function RepeatOrderButton({
  orderId,
  orderNumber,
}: {
  orderId: string;
  orderNumber: number;
}) {
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const toast = useToast();

  const mutation = useMutation({
    mutationFn: async () => {
      const repeat = await cabinetPost<{ items?: RepeatItem[] }>(
        `/orders/my/${orderId}/repeat`,
      );
      // Актуальные карточки товаров нужны корзине для ссылки и цены за кг
      let products: ProductCard[] = [];
      try {
        const catalog = await cabinetGet<Page<ProductCard>>("/products", { limit: 100 });
        products = catalog.data.items ?? [];
      } catch {
        // Каталог недоступен — подставим минимум данных, чек покажет нули
      }
      return (repeat.data.items ?? []).map((item) => ({
        item,
        product: products.find((product) => product.id === item.productId),
      }));
    },
    onSuccess: (rows) => {
      if (rows.length === 0) {
        toast.show("В этой заявке нечего повторить", "error");
        return;
      }
      rows.forEach(({ item, product }) =>
        addItem({
          productId: item.productId,
          slug: product?.slug ?? "",
          title: product?.title ?? `Торт из заявки №${orderNumber}`,
          pricePerKg: product?.pricePerKg ?? "",
          weightKg: Number(item.weightKg),
        }),
      );
      toast.show(`Состав заявки №${orderNumber} в корзине`, "success");
      router.push("/order");
    },
    onError: (error) => {
      toast.show(getApiErrorMessage(error), "error");
    },
  });

  return (
    <Button
      variant="secondary"
      size="sm"
      type="button"
      loading={mutation.isPending}
      onClick={() => mutation.mutate()}
    >
      Заказать снова
    </Button>
  );
}