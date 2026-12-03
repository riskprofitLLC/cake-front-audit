import type { CabinetHttpError } from "@/lib/api/http";

/** Ответ 401 в кабинете покупателя: токен истёк или сессия закрыта */
export function isUnauthorized(error: unknown): boolean {
  return (error as CabinetHttpError | null)?.response?.status === 401;
}