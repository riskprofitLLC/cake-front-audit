"use client";

import { useState } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { formatMoney, toNumber } from "@/lib/utils/money";
import { cartCakesTotal, useCartStore, type CartItem } from "@/store/cart";
// Границы массы и сроки берём точечными запросами по слагам корзины
import { useCartProductIndex, weightBoundsOf } from "@/components/catalog/queries";
import { usePublicSettings } from "@/app/order/queries";
import { Drawer } from "@/components/ui/Drawer";

const WEIGHT_STEP = 0.5;

// Кнопка шага массы в строке корзины
const stepButtonClass =
  "rounded-lg border border-cream-300 p-1 text-ink-700 " +
  "hover:bg-cream-100 disabled:cursor-not-allowed disabled:opacity-40";

/** Округление до шага 0.5 кг без накопления погрешности float */
function roundStep(value: number): number {
  return Math.round(value / WEIGHT_STEP) * WEIGHT_STEP;
}

/** Русская форма слова «позиция» для счётчика корзины */
function positionsLabel(count: number): string {
  const tail = count % 10;
  const hundred = count % 100;
  const form =
    tail === 1 && hundred !== 11
      ? "позиция"
      : tail >= 2 && tail <= 4 && (hundred < 10 || hundred >= 20)
        ? "позиции"
        : "позиций";
  return `${count} ${form}`;
}

/**
 * Корзина витрины в правом ящике: состав, правка массы шагом .5 кг,
 * удаление с возвратом и итог тортов без доставки.
 */
export function CartDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const items = useCartStore((state) => state.items);
  const setWeight = useCartStore((state) => state.setWeight);
  const removeItem = useCartStore((state) => state.removeItem);
  const addItem = useCartStore((state) => state.addItem);
  const { index } = useCartProductIndex(items);
  // Доставка — фиксированная цена из публичных настроек витрины
  const settings = usePublicSettings();
  const deliveryPrice = settings.data ? toNumber(settings.data.deliveryPrice) : 0;
  // Последняя удалённая позиция живёт до конца сеанса ящика — её можно вернуть
  const [undoItem, setUndoItem] = useState<CartItem | null>(null);

  const boundsOf = (item: CartItem) =>
    weightBoundsOf(item, index[item.slug]);

  const changeWeight = (item: CartItem, delta: number) => {
    const { min, max } = boundsOf(item);
    const next = roundStep(item.weightKg + delta);
    if (next < min || (max !== undefined && next > max)) return;
    setWeight(item.productId, next);
  };

  const handleRemove = (item: CartItem) => {
    setUndoItem(item);
    removeItem(item.productId);
  };

  const handleUndo = () => {
    if (!undoItem) return;
    addItem(undoItem);
    setUndoItem(null);
  };

  const cakesTotal = cartCakesTotal(items);
  // Суммарный масса заказа — по ней продавец ориентируется в сроке
  const totalWeight = items.reduce((sum, item) => sum + item.weightKg, 0);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Корзина"
      footer={
        items.length >0 ? (
          <div className="grid gap-[14px]">
            <dl className="grid gap-[8px] text-[13px]">
              <div className="flex items-center justify-between gap-[12px]">
                <dt className="text-gold-700">Торты</dt>
                <dd>
                  {positionsLabel(items.length)} · {totalWeight.toFixed(1)} кг
                </dd>
              </div>
              <div className="flex items-center justify-between gap-[12px]">
                <dt className="text-gold-700">Доставка курьером</dt>
                <dd>
                  {deliveryPrice >0 ? `от ${formatMoney(deliveryPrice)}` : "уточняется"}
                </dd>
              </div>
            </dl>
            <div className="flex items-baseline justify-between gap-[12px] border-t border-cream-200 pt-[10px]">
              <span className="text-[13px] font-medium uppercase tracking-wide text-gold-700">
                Итого за торты
              </span>
              <span className="font-serif text-[26px] font-bold tabular-nums">
                {formatMoney(cakesTotal)}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-ink-400">
              Стоимость доставки добавится на следующем шаге при выборе способа
              получения. При самовывозе доплаты нет.
            </p>
            <Link href="/order" onClick={onClose} className="block">
              <Button fullWidth size="lg">
                <ShoppingBag className="h-[18px] w-[18px]" />
                Перейти к оформлению
              </Button>
            </Link>
          </div>
        ) : undefined
      }
    >
                {undoItem ? (
            <div className="flex items-center justify-between gap-[12px] rounded-xl border border-gold-500 bg-gold-200/40 px-[14px] py-[10px]">
              <span className="text-[13px]">{undoItem.title} удалён</span>
              <button
                type="button"
                onClick={handleUndo}
                aria-label={`Вернуть ${undoItem.title} в корзину`}
                className="inline-flex items-center gap-[6px] rounded-lg px-[8px] py-[4px] text-[13px] font-semibold hover:text-blush-700"
              >
                <Undo2 className="h-[14px] w-[14px]" />
                Вернуть
              </button>
            </div>
          ) : null}
      {items.length ===0 ? (
        <EmptyState
          title="Корзина пуста"
          description="Выберите торт в каталоге и укажите массу — она попадёт сюда."
          action={
            <Link href="/cakes" onClick={onClose}>
              <Button variant="secondary">В каталог</Button>
            </Link>
          }
        />
      ) : (
        <>
          <ul className="grid gap-[14px]">
            {items.map((item) => {
              const { min, max } = boundsOf(item);
              return (
                <li
                  key={item.productId}
                  className={
                    "flex flex-col overflow-hidden rounded-xl " +
                    "border border-cream-200 bg-white sm:flex-row sm:items-start " +
                    "sm:gap-[14px] sm:p-[12px]"
                  }
                >
                  <div
                    className={
                      "relative aspect-square w-full shrink-0 overflow-hidden " +
                      "bg-cream-100 sm:h-[72px] sm:w-[72px] sm:rounded-lg"
                    }
                  >
                    <ImageWithFallback
                      src={index[item.slug]?.coverUrl ?? null}
                      alt={item.title}
                      width={144}
                      height={144}
                      priority
                    />
                  </div>
                  <div className="min-w-0 flex-1 p-[12px] sm:p-0">
                    <div className="flex items-start justify-between gap-[8px]">
                      <Link
                        href={`/cakes/${item.slug}`}
                        onClick={onClose}
                        className="text-[14px] font-medium hover:text-blush-700"
                      >
                        {item.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleRemove(item)}
                        aria-label={`Удалить ${item.title}`}
                        className="rounded-lg p-1 text-ink-400 hover:bg-cream-100 hover:text-blush-700"
                      >
                        <Trash2 className="h-[16px] w-[16px]" />
                      </button>
                    </div>
                    <p className="mt-[4px] text-[13px] text-ink-400">
                      {formatMoney(item.pricePerKg)}/кг ·{" "}
                      {formatMoney(Number(item.pricePerKg) * item.weightKg)}
                    </p>
                    <div className="mt-[8px] flex items-center gap-[8px]">
                      <button
                        type="button"
                        onClick={() => changeWeight(item, -WEIGHT_STEP)}
                        disabled={item.weightKg <= min}
                        aria-label={`Уменьшить массу ${item.title}`}
                        className={stepButtonClass}
                      >
                        <Minus className="h-[16px] w-[16px]" />
                      </button>
                      <span className="min-w-[64px] text-center text-[13px] font-medium tabular-nums">
                        {item.weightKg.toFixed(1)} кг
                      </span>
                      <button
                        type="button"
                        onClick={() => changeWeight(item, WEIGHT_STEP)}
                        disabled={max !== undefined && item.weightKg >= max}
                        aria-label={`Увеличить массу ${item.title}`}
                        className={stepButtonClass}
                      >
                        <Plus className="h-[16px] w-[16px]" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Drawer>
  );
}
