"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { MyOrderItem, Page } from "@/lib/api/types";
import { cabinetGet } from "@/lib/api/http";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { Button } from "@/components/ui/Button";
import { Card, CardDescription, CardTitle } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { MyOrderCard } from "./MyOrderCard";
import { isUnauthorized } from "./sessionGuard";

const MY_ORDERS_KEY = ["cabinet", "my-orders"];

/** Кабинет покупателя: список его заявок со статусами и суммами (F15) */
export function CustomerCabinetPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated, hydrated, customer, logout } = useCustomerAuth();

  // Без сессии покупателя уводим на вход по коду и возвращаем в кабинет
  useEffect(() => {
    if (hydrated && !isAuthenticated) router.replace("/login?next=/cabinet");
  }, [hydrated, isAuthenticated, router]);

  const ordersQuery = useQuery({
    queryKey: MY_ORDERS_KEY,
    queryFn: async () => {
      const response = await cabinetGet<Page<MyOrderItem>>("/orders/my", { limit: 50 });
      return response.data;
    },
    enabled: hydrated && isAuthenticated,
  });

  // Fetch-слой кабинета не умеет обновлять токен: на 401 закрываем сессию
  // и уводим на вход по коду, как это делает axios-слой остальных разделов
  useEffect(() => {
    if (isUnauthorized(ordersQuery.error)) {
      logout();
      router.replace("/login?next=/cabinet");
    }
  }, [ordersQuery.error, logout, router]);

  if (!hydrated || !isAuthenticated) {
    return (
      <Card>
        <CardTitle>Личный кабинет</CardTitle>
        <CardDescription>Проверяем вход…</CardDescription>
      </Card>
    );
  }

  const orders = ordersQuery.data?.items ?? [];

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-h1">Личный кабинет</h1>
          <p className="mt-2 text-sm text-muted">
            Заявки покупателя{customer?.email ? ` ${customer.email}` : ""} —
            статусы, суммы и состав. Вход по коду на email, пароль не нужен.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/chat">
            <Button variant="outline" size="sm" type="button">
              Переписка с кондитерской
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            type="button"
            onClick={() => {
              logout();
              router.replace("/");
            }}
          >
            Выйти
          </Button>
        </div>
      </div>

      {ordersQuery.isPending ? (
        <div className="grid gap-4">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : ordersQuery.isError ? (
        <EmptyState
          title="Не удалось загрузить заявки"
          description="Проверьте соединение и попробуйте снова."
          action={
            <Button
              variant="outline"
              type="button"
              onClick={() => queryClient.invalidateQueries({ queryKey: MY_ORDERS_KEY })}
            >
              Повторить
            </Button>
          }
        />
      ) : orders.length === 0 ? (
        <EmptyState
          title="Заявок пока нет"
          description="Оформите первый заказ в каталоге — он появится здесь вместе со статусом."
          action={
            <Button type="button" onClick={() => router.push("/cakes")}>
              Выбрать торт
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4">
          {orders.map((order) => (
            <MyOrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}