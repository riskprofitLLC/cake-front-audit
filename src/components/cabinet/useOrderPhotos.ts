"use client";

import { useQuery } from "@tanstack/react-query";
import type { MyOrderDetail } from "@/lib/api/types";
import { cabinetGet } from "@/lib/api/http";

/**
 * Превью фото готового торта в списке заявок. Ключ общий со страницей
 * заявки — переход в детали открывается мгновенно из кэша.
 */
export function useOrderPhotos(orderId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["cabinet", "order", orderId],
    queryFn: async () => {
      const response = await cabinetGet<MyOrderDetail>(`/orders/my/${orderId}`);
      return response.data;
    },
    enabled,
    retry: false,
    staleTime: 60_000,
  });
}