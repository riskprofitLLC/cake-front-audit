"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { cn } from "@/lib/utils/cn";

const STEP = 0.5;

/** Округление до шага 0.5 кг без накопления погрешности float */
export function roundWeight(value: number): number {
  return Math.round(value / STEP) * STEP;
}

/** Выбор массы торта в кг: шаг 0.5, границы min/max из карточки товара */
export function WeightSelector({
  minKg,
  maxKg,
  valueKg,
  onChange,
}: {
  minKg?: number | null;
  maxKg?: number | null;
  valueKg: number;
  onChange: (kg: number) => void;
}) {
  const min = minKg ?? STEP;
  const max = maxKg ?? undefined;

  // Черновик набираемого текста: без него контролируемое поле возвращает
  // своё значение на каждом символе и десятичная точка не вводится
  const [draft, setDraft] = useState<string | null>(null);

  const clamp = (raw: number) => {
    let next = roundWeight(raw);
    if (next < min) next = min;
    if (max !== undefined && next > max) next = max;
    return next;
  };

  const commit = (raw: number) => {
    if (!Number.isFinite(raw)) return;
    onChange(clamp(raw));
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    setDraft(raw);
    if (raw.trim() === "") return; // пустое поле разбираем на выходе из него
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return; // недописанное число («-», «.»)
    if (parsed < min || (max !== undefined && parsed > max)) {
      // Выход за границы правим сразу и показываем исправленное значение
      setDraft(null);
      commit(parsed);
      return;
    }
    commit(parsed); // в границах — живой пересчёт цены, текст не трогаем
  };

  const handleBlur = () => {
    if (draft === null) return;
    setDraft(null);
    commit(draft.trim() === "" ? valueKg : Number(draft));
  };

  const stepBy = (delta: number) => {
    setDraft(null);
    commit(valueKg + delta);
  };

  return (
    <div className="grid gap-2">
      <Label htmlFor="weight-kg" required>
        Масса торта, кг
      </Label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => stepBy(-STEP)}
          disabled={valueKg <= min}
          aria-label="Уменьшить массу"
          className="rounded-card border border-line p-2 text-espresso hover:bg-surface-sunken disabled:opacity-40"
        >
          <Minus className="h-4 w-4" />
        </button>
        <Input
          id="weight-kg"
          // Текст с decimal-раскладкой вместо type=number: контролируемый
          // number-инпут переформатирует значение на каждом символе,
          // и десятичная дробь («3.5») физически не набирается
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={draft ?? String(valueKg)}
          onChange={handleChange}
          onBlur={handleBlur}
          // При фокусе выделяем массу: набор заменяет значение, а не дописывает к нему
          onFocus={(event) => event.target.select()}
          className={cn("text-center")}
        />
        <button
          type="button"
          onClick={() => stepBy(STEP)}
          disabled={max !== undefined && valueKg >= max}
          aria-label="Увеличить массу"
          className="rounded-card border border-line p-2 text-espresso hover:bg-surface-sunken disabled:opacity-40"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
      <p className="text-xs text-subtle">
        Шаг 0.5 кг{minKg || maxKg ? ` · доступно от ${min}${max !== undefined ? ` до ${max}` : ""} кг` : ""}
      </p>
    </div>
  );
}