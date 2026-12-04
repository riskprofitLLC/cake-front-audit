"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { getApiErrorMessage } from "@/lib/api/client";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Card, CardTitle } from "@/components/ui/Card";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import {
  useAdminSettings,
  usePublicSettings,
  useUpdateAdminSettings,
} from "@/components/admin/queries";

/** Настройки кабинета: доставка, предоплата, самовывоз, интервалы (F10) */

// Лимиты контракта на список интервалов доставки
const SLOTS_MAX_ITEMS = 20;
const SLOT_MAX_LENGTH = 20;

interface SettingsInitial {
  deliveryPrice: string;
  prepaymentPercent: string;
  pickupAddress: string;
  slots: string[];
}

export default function AdminSettingsPage() {
  const settingsQuery = useAdminSettings();
  const publicSettingsQuery = usePublicSettings();

  if (settingsQuery.isLoading || publicSettingsQuery.isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (settingsQuery.isError || !settingsQuery.data) {
    return (
      <EmptyState
        title="Не удалось загрузить настройки"
        description="Проверьте соединение и попробуйте снова."
        action={
          <Button
            variant="outline"
            type="button"
            onClick={() => void settingsQuery.refetch()}
          >
            Повторить
          </Button>
        }
      />
    );
  }

  const settings = settingsQuery.data;

  // Форма монтируется только с загруженными данными и пересоздаётся после рефетча
  const initial: SettingsInitial = {
    deliveryPrice: String(Number(settings.deliveryPrice)),
    prepaymentPercent: String(Number(settings.prepaymentDefaultPercent)),
    pickupAddress: settings.pickupAddress,
    slots: publicSettingsQuery.data?.deliverySlots ?? [],
  };

  return <SettingsForm key={settingsQuery.dataUpdatedAt} initial={initial} />;
}

function SettingsForm({ initial }: { initial: SettingsInitial }) {
  const toast = useToast();
  const updateSettings = useUpdateAdminSettings();

  const [deliveryPrice, setDeliveryPrice] = useState(initial.deliveryPrice);
  const [prepaymentPercent, setPrepaymentPercent] = useState(
    initial.prepaymentPercent,
  );
  const [pickupAddress, setPickupAddress] = useState(initial.pickupAddress);
  const [slots, setSlots] = useState<string[]>(initial.slots);
  const [errors, setErrors] = useState<Record<string, string>>({});
  function validate(): boolean {
    const next: Record<string, string> = {};
    if (
      !/^\d+(\.\d{1,2})?$/.test(deliveryPrice.trim()) ||
      Number(deliveryPrice) < 0
    ) {
      next.deliveryPrice = "Стоимость доставки — число не меньше нуля";
    }
    if (!/^\d+$/.test(prepaymentPercent.trim())) {
      next.prepaymentPercent = "Процент — целое число";
    } else if (
      Number(prepaymentPercent) < 10 ||
      Number(prepaymentPercent) > 100
    ) {
      next.prepaymentPercent = "Предоплата от 10% до 100%";
    }
    if (pickupAddress.length > 500)
      next.pickupAddress = "Адрес до 500 символов";
    if (slots.length < 1 || slots.length > SLOTS_MAX_ITEMS) {
      next.slots = `Интервалов от 1 до ${SLOTS_MAX_ITEMS}`;
    } else if (
      slots.some((slot) => slot.trim() === "" || slot.length > SLOT_MAX_LENGTH)
    ) {
      next.slots = `Каждый интервал до ${SLOT_MAX_LENGTH} символов и не пустой`;
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function save() {
    if (!validate()) return;
    try {
      await updateSettings.mutateAsync({
        deliveryPrice: String(Number(deliveryPrice)),
        // Контракт: предоплата — int 10..100, а не строка
        prepaymentDefaultPercent: Number(prepaymentPercent),
        pickupAddress: pickupAddress.trim(),
        deliverySlots: slots.map((slot) => slot.trim()),
      });
      toast.show("Настройки сохранены", "success");
    } catch (error) {
      toast.show(getApiErrorMessage(error), "error");
    }
  }

  return (
    <div className="grid gap-5">
      <Card className="grid gap-4">
        <CardTitle>Доставка и предоплата</CardTitle>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="delivery-price" required>
              Стоимость доставки, ₽
            </Label>
            <Input
              id="delivery-price"
              inputMode="decimal"
              value={deliveryPrice}
              onChange={(event) => setDeliveryPrice(event.target.value)}
            />
            <FieldError message={errors.deliveryPrice} />
          </div>
          <div>
            <Label htmlFor="prepayment" required>
              Предоплата по умолчанию, %
            </Label>
            <Input
              id="prepayment"
              inputMode="numeric"
              value={prepaymentPercent}
              onChange={(event) => setPrepaymentPercent(event.target.value)}
            />
            <FieldError message={errors.prepaymentPercent} />
          </div>
        </div>
        <div>
          <Label htmlFor="pickup-address" required>
            Адрес самовывоза
          </Label>
          <Input
            id="pickup-address"
            value={pickupAddress}
            onChange={(event) => setPickupAddress(event.target.value)}
          />
          <FieldError message={errors.pickupAddress} />
        </div>
      </Card>

      <Card className="grid gap-4">
        <CardTitle>Интервалы доставки</CardTitle>
        <p className="text-muted text-sm">
          Окна, из которых покупатель выбирает время получения. Меняются только
          для будущих заявок.
        </p>
        <ul className="grid gap-2 sm:max-w-md">
          {slots.map((slot, index) => (
            <li key={index} className="flex items-center gap-2">
              <Input
                aria-label={`Интервал ${index + 1}`}
                value={slot}
                maxLength={SLOT_MAX_LENGTH}
                onChange={(event) =>
                  setSlots(
                    slots.map((item, i) =>
                      i === index ? event.target.value : item,
                    ),
                  )
                }
              />
              <Button
                variant="ghost"
                size="sm"
                type="button"
                aria-label={`Удалить интервал ${index + 1}`}
                onClick={() => setSlots(slots.filter((_, i) => i !== index))}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
        {slots.length < SLOTS_MAX_ITEMS ? (
          <div>
            <Button
              variant="secondary"
              size="sm"
              type="button"
              onClick={() => setSlots([...slots, ""])}
            >
              <Plus className="h-4 w-4" />
              Добавить интервал
            </Button>
          </div>
        ) : null}
        <FieldError message={errors.slots} />
      </Card>

      <div className="flex justify-end">
        <Button
          type="button"
          loading={updateSettings.isPending}
          onClick={() => void save()}
        >
          Сохранить настройки
        </Button>
      </div>
    </div>
  );
}
