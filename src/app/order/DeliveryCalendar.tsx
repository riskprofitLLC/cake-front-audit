"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

const MONTHS = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
];

// Базовый класс дня общий для всех состояний — сетка не «прыгает» при смене статуса
const dayBase = "rounded-lg py-1.5 text-sm transition-colors";
const daySelected = `${dayBase} bg-blush-500 font-semibold text-white`;
const dayToday = `${dayBase} border border-gold-500 text-espresso`;
const dayNormal = `${dayBase} text-espresso hover:bg-surface-sunken`;
// Недоступный день читаем серым из палитры и зачёркиваем — без потери контраста
const dayDisabled = `${dayBase} cursor-not-allowed text-subtle line-through`;

/** Локальная дата в формате YYYY-MM-DD (без сдвига таймзоны) */
export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Дата плюс N календарных дней */
export function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  return toIsoDate(new Date(year, month - 1, day + days));
}

/** Дата по-русски: 15 декабря */
export function formatRuDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
  }).format(new Date(year, month - 1, day));
}

/** Дата для скринридера: «15 декабря, воскресенье» вместо нечитаемого ISO */
export function formatRuFullDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    weekday: "long",
  }).format(new Date(year, month - 1, day));
}

/** Месяц даты в виде состояния календаря */
function monthOf(yearMonth: string): { year: number; month: number } {
  const [year, month] = yearMonth.split("-").map(Number);
  return { year, month };
}

/** Календарь выбора даты: даты раньше минимального срока изготовления недоступны */
export function DeliveryCalendar({
  value,
  onChange,
  minDate,
}: {
  value?: string;
  onChange: (date: string) => void;
  minDate: string;
}) {
  const base = value ?? minDate;
  // Ключ месяца опорной даты: по нему ловим смену минимальной даты
  const baseMonth = `${base.slice(0, 4)}-${base.slice(5, 7)}`;
  const [view, setView] = useState(() => monthOf(baseMonth));
  // Месяц, на который сейчас открыт календарь
  const [viewMonth, setViewMonth] = useState(baseMonth);

  // Смена минимальной даты (сроки товаров догрузились) открывает её месяц
  if (viewMonth !== baseMonth) {
    setViewMonth(baseMonth);
    setView(monthOf(baseMonth));
  }

  const todayIso = toIsoDate(new Date());
  const firstDay = new Date(view.year, view.month - 1, 1);
  const daysInMonth = new Date(view.year, view.month, 0).getDate();
  // Смещение до понедельника: воскресенье (0) становится шестым днём
  const offset = (firstDay.getDay() + 6) % 7;

  const shiftMonth = (delta: number) =>
    setView((current) => {
      const date = new Date(current.year, current.month - 1 + delta, 1);
      return { year: date.getFullYear(), month: date.getMonth() + 1 };
    });

  // Навигация в прошлое ограничена текущим месяцем
  const prevDisabled =
    view.year * 12 + view.month <=
    Number(todayIso.slice(0, 4)) * 12 + Number(todayIso.slice(5, 7));

  return (
    <div className="border-line-subtle rounded-panel border bg-surface p-4">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => shiftMonth(-1)}
          disabled={prevDisabled}
          aria-label="Предыдущий месяц"
          className="text-espresso hover:bg-surface-sunken rounded-lg p-1 disabled:opacity-30"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <span className="text-espresso font-medium">
          {MONTHS[view.month - 1]} {view.year}
        </span>
        <button
          type="button"
          onClick={() => shiftMonth(1)}
          aria-label="Следующий месяц"
          className="text-espresso hover:bg-surface-sunken rounded-lg p-1"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div className="text-subtle grid grid-cols-7 gap-1 text-center text-xs">
        {WEEKDAYS.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: offset }).map((_, index) => (
          <span key={`empty-${index}`} />
        ))}
        {Array.from({ length: daysInMonth }).map((_, index) => {
          const iso = toIsoDate(new Date(view.year, view.month - 1, index + 1));
          const disabled = iso < minDate;
          const selected = iso === value;
          // Скринридеру нужна человекочитаемая дата, а не ISO-строка
          const label = formatRuFullDate(iso);
          const dayClass = selected
            ? daySelected
            : disabled
              ? dayDisabled
              : iso === todayIso
                ? dayToday
                : dayNormal;

          return (
            <button
              key={iso}
              type="button"
              data-date={iso}
              disabled={disabled}
              onClick={() => onChange(iso)}
              aria-label={
                selected
                  ? `${label}, выбрано`
                  : disabled
                    ? `${label}, недоступно`
                    : label
              }
              aria-pressed={selected}
              className={cn(dayClass)}
            >
              {index + 1}
            </button>
          );
        })}
      </div>

      <p className="text-subtle mt-3 text-xs">
        Зачёркнутые дни недоступны. Ближайшая дата — {formatRuDate(minDate)}{" "}
        (срок изготовления)
      </p>
    </div>
  );
}
