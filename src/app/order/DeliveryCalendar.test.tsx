import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import {
  DeliveryCalendar,
  addDays,
  formatRuDate,
  formatRuFullDate,
  toIsoDate,
} from "./DeliveryCalendar";

/** Календарь заявки: навигация по месяцам, недоступные даты и выбор дня */

const today = toIsoDate(new Date());
const minDate = addDays(today, 3);

// Дни ищем по человекочитаемому aria-label («15 декабря, воскресенье»), не по ISO
const dayButton = (iso: string) =>
  screen.getByRole("button", { name: new RegExp(formatRuFullDate(iso)) });

describe("DeliveryCalendar", () => {
  it("открывается на месясте минимальной даты и выбирает день", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DeliveryCalendar value={minDate} onChange={onChange} minDate={minDate} />,
    );

    // Выбранная дата помечена как нажатая
    expect(dayButton(minDate)).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    const free = addDays(minDate, 1);
    await user.click(dayButton(free));
    expect(onChange).toHaveBeenCalledWith(free);
  });

  it("даты раньше минимального срока недоступны", () => {
    render(
      <DeliveryCalendar value={minDate} onChange={() => {}} minDate={minDate} />,
    );

    const early = addDays(minDate, -1);
    expect(dayButton(early)).toBeDisabled();
  });

  it("листает месяцы вперёд и назад", async () => {
    const user = userEvent.setup();
    render(
      <DeliveryCalendar value={minDate} onChange={() => {}} minDate={minDate} />,
    );

const header = screen.getByText(/\d{4}$/);
const before = header.textContent;
await user.click(screen.getByRole("button", { name: "Следующий месяц" }));
expect(screen.getByText(/\d{4}$/).textContent).not.toBe(before);

await user.click(screen.getByRole("button", { name: "Предыдущий месяц" }));
expect(screen.getByText(/\d{4}$/).textContent).toBe(before);
});

  it("в прошлое не уходит дальше текущего месяца", async () => {
    const user = userEvent.setup();
    render(
      <DeliveryCalendar value={minDate} onChange={() => {}} minDate={minDate} />,
    );

    // Календарь открыт на месясте минимальной даты — это текущий месяц,
    // поэтому шаг в прошлое заблокирован
    const prev = screen.getByRole("button", { name: "Предыдущий месяц" });
    expect(prev).toBeDisabled();

    // Из следующего месяца возврат уже доступен
    await user.click(screen.getByRole("button", { name: "Следующий месяц" }));
    expect(screen.getByRole("button", { name: "Предыдущий месяц" })).toBeEnabled();
  });

  it("без выбранной даты открывается на минимальной", () => {
    render(<DeliveryCalendar onChange={() => {}} minDate={minDate} />);

    expect(dayButton(minDate)).toBeInTheDocument();
  });

  it("текущий день отмечает золотой рамкой", () => {
    // Минимальная дата в прошлом, а выбрана другая дата текущего месяца —
    // значит сегодня попадает в календарь свободным
    const pastMin = addDays(today, -5);
    render(
      <DeliveryCalendar
        value={addDays(today, 2)}
        onChange={() => {}}
        minDate={pastMin}
      />,
    );

    expect(dayButton(today).className).toContain(
      "border-gold-500",
    );
  });


  it("следит за минимальной датой и открывает её месяц", () => {
    // Сроки товаров догрузились позже — минимальная дата уехала в другой месяц
    const farMin = addDays(today, 40);
    const { rerender } = render(
      <DeliveryCalendar value={today} onChange={() => {}} minDate={today} />,
    );
    const monthBefore = screen.getByText(/\d{4}$/).textContent;

    rerender(
      <DeliveryCalendar value={farMin} onChange={() => {}} minDate={farMin} />,
    );

    expect(screen.getByText(/\d{4}$/).textContent).not.toBe(monthBefore);
    expect(dayButton(farMin)).toBeInTheDocument();
  });

  it("выбранный и недоступный дни получают базовый класс сетки", () => {
    render(
      <DeliveryCalendar value={minDate} onChange={() => {}} minDate={minDate} />,
    );

    // Выбранный день: база + подсветка, иначе кнопка «съезжает» по высоте
    expect(dayButton(minDate).className).toContain("rounded-lg");
    expect(dayButton(minDate).className).toContain("bg-blush-500");
    // Недоступный день читаемым серым из палитры, а не cream-300
    const early = dayButton(addDays(minDate, -1));
    expect(early.className).toContain("text-ink-400");
    expect(early.className).not.toContain("text-cream-300");
  });

  it("имя дня содержит дату и день недели для скринридера", () => {
    render(
      <DeliveryCalendar value={minDate} onChange={() => {}} minDate={minDate} />,
    );

    const name = dayButton(minDate).getAttribute("aria-label") ?? "";
    expect(name).toMatch(/декабря|января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября/);
    expect(name).toMatch(/понедельник|вторник|среда|четверг|пятница|суббота|воскресенье/);
  });

  it("считает локальную дату и добавляет дни без сдвига таймзоны", () => {
    expect(toIsoDate(new Date(2026, 11, 15))).toBe("2026-12-15");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(formatRuDate("2026-12-15")).toMatch(/15 декабря/);
  });
});
