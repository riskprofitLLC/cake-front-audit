import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { AdminOrderItem } from "@/lib/api/types";
import { buildDailyBuckets, RevenueChart } from "./RevenueChart";

/** Мини-график дашборда: окно в 14 дней, отменённые заявки не идут в выручку */

// Тот же формат подписей дней, что и в компоненте — не зависим от часового пояса
const dayFormat = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
});

// Полдень по Москве: перевод даты в ISO не уводит её в соседний день
const NOW = new Date("2026-12-03T09:00:00.000Z");

function order(
  id: string,
  createdAt: string,
  status: AdminOrderItem["status"],
  totalPrice: string,
): AdminOrderItem {
  return {
    id,
    number: Number(id.slice(1)),
    customerName: "Анна",
    phone: "+7 916 555-11-22",
    contactMethod: "PHONE",
    deliveryMethod: "PICKUP",
    address: null,
    desiredDate: "2026-12-10",
    deliverySlot: "12–14",
    inscription: null,
    comment: null,
    status,
    totalPrice,
    deliveryPrice: "0.00",
    prepaymentAmount: "0.00",
    createdAt,
    items: [],
  };
}

describe("buildDailyBuckets", () => {
  it("раскладывает заявки по дням окна из 14 дней", () => {
    const buckets = buildDailyBuckets(
      [
        order("o1", "2026-11-25T10:00:00.000Z", "DONE", "1000.00"),
        order("o2", "2026-11-25T20:00:00.000Z", "CONFIRMED", "2000.00"),
        order("o3", "2026-12-01T08:00:00.000Z", "NEW", "500.00"),
      ],
      NOW,
    );

    expect(buckets).toHaveLength(14);
    expect(buckets[0].date).toBe("2026-11-20");
    expect(buckets[13].date).toBe("2026-12-03");
    const day = buckets.find((bucket) => bucket.date === "2026-11-25")!;
    expect(day.count).toBe(2);
    expect(day.revenue).toBe(3000);
  });

  it("отменённую заявку считает штукой, но не выручкой", () => {
    const buckets = buildDailyBuckets(
      [
        order("o1", "2026-12-01T10:00:00.000Z", "CANCELLED", "900.00"),
        order("o2", "2026-12-01T11:00:00.000Z", "DONE", "100.00"),
      ],
      NOW,
    );

    const day = buckets.find((bucket) => bucket.date === "2026-12-01")!;
    expect(day.count).toBe(2);
    expect(day.revenue).toBe(100);
  });

  it("игнорирует заявки вне окна и оставляет пустые дни нулями", () => {
    const buckets = buildDailyBuckets(
      [
        order("o1", "2026-11-19T23:00:00.000Z", "DONE", "700.00"),
        order("o2", "2026-12-04T10:00:00.000Z", "DONE", "700.00"),
      ],
      NOW,
    );

    expect(buckets.every((bucket) => bucket.count === 0)).toBe(true);
    expect(buckets.reduce((sum, bucket) => sum + bucket.revenue, 0)).toBe(0);
  });
});

describe("RevenueChart", () => {
  const orders = [
    order("o1001", "2026-11-25T10:00:00.000Z", "DONE", "4700.00"),
    order("o1002", "2026-12-01T18:40:00.000Z", "IN_PROGRESS", "5750.00"),
    order("o1003", NOW.toISOString(), "NEW", "7300.00"),
  ];

  it("подписывает итоги по дням окна и столбцы в подписи диаграммы", () => {
    render(<RevenueChart orders={orders} />);

    expect(screen.getByText(/за 14 дней:\s*3 заявок/)).toBeInTheDocument();
    expect(screen.getByText(/17\s*750\s*₽/)).toBeInTheDocument();
    // Подпись перечисляет дни окна с числом заявок в каждом
    const label = screen.getByRole("img").getAttribute("aria-label")!;
    expect(label).toContain(`${dayFormat.format(new Date("2026-11-25"))} —`);
    expect(label).toContain(`${dayFormat.format(NOW)} —`);
  });

  it("красит столбцами только дни с заявками", () => {
    render(<RevenueChart orders={orders} />);

    // Три дня с заявками из набора, остальные одиннадцать дней пустые
    expect(document.querySelectorAll(".fill-gold-500")).toHaveLength(3);
    expect(document.querySelectorAll(".fill-cream-200")).toHaveLength(11);
  });

  it("на пустом списке показывает нули и подписи крайних дней окна", () => {
    render(<RevenueChart orders={[]} />);

    expect(screen.getByText(/за 14 дней:\s*0 заявок/)).toBeInTheDocument();
    const revenueNote = screen.getByText(/^Выручка за эти дни/);
    expect(revenueNote).toHaveTextContent(
      "Выручка за эти дни (без отменённых, по дате создания): 0 ₽",
    );
  });
});
