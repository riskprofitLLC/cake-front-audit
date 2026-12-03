"use client";

import { cn } from "@/lib/utils/cn";

/** Быстрые пресеты массы по границам товара: минимум, середина и максимум */
export function weightPresets(
  minKg?: number | null,
  maxKg?: number | null,
): number[] {
  const min = minKg ?? undefined;
  const max = maxKg ?? undefined;
  if (min === undefined && max === undefined) return [];
  const values: number[] = [];
  const push = (value: number) => {
    // Шаг 0.5 кг и защита от дублей на узких границах
    const rounded = Math.round(value * 2) / 2;
    if (!values.includes(rounded)) values.push(rounded);
  };
  if (min !== undefined) push(min);
  if (min !== undefined && max !== undefined) push((min + max) / 2);
  if (max !== undefined) push(max);
  return values;
}

/** Чипы быстрого выбора массы; при отсутствии границ не рендерится */
export function WeightPresets({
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
  const presets = weightPresets(minKg, maxKg);
  if (presets.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-[8px]">
      {presets.map((preset) => {
        const active = preset === valueKg;
        return (
          <button
            key={preset}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(preset)}
            className={cn(
              "rounded-full border px-[12px] py-[6px] text-sm transition-colors",
              active
                ? "border-gold-500 bg-gold-200/40 text-ink font-medium"
                : "border-cream-300 text-ink hover:bg-cream-100 bg-white",
            )}
          >
            {preset} кг
          </button>
        );
      })}
    </div>
  );
}
