"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { publicGet, publicPost } from "@/lib/api/http";
import type {
  CreateOrderDto,
  CreateOrderResponse,
  PublicSettings,
} from "@/lib/api/types";

/** Настройки витрины из контракта */
export function usePublicSettings() {
  return useQuery({
    queryKey: ["settings", "public"],
    queryFn: () => publicGet<PublicSettings>("/settings/public"),
    staleTime: 5 * 60_000,
  });
}

/** Создание заявки без регистрации (POST /orders) */
export function useCreateOrder() {
  return useMutation({
    mutationFn: (dto: CreateOrderDto) => publicPost<CreateOrderResponse>("/orders", dto),
  });
}