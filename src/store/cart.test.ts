import { beforeEach, describe, expect, it } from "vitest";
import {
  cartCakesTotal,
  cartMaxBakingDays,
  useCartStore,
  type CartItem,
} from "./cart";

/** Логика корзины: снапшот цены, замена веса, удаление и сумма */

const medovik: CartItem = {
  productId: "aaaaaaaa-aaaa-4aaa-8aaa-000000000001",
  slug: "medovik",
  title: "Медовик классический",
  pricePerKg: "2200.00",
  weightKg: 2,
};

const napoleon: CartItem = {
  productId: "aaaaaaaa-aaaa-4aaa-8aaa-000000000002",
  slug: "napoleon",
  title: "Наполеон",
  pricePerKg: "2400.00",
  weightKg: 3,
};

describe("store корзины", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [] });
  });

  it("считает сумму как цена за кг × массу по всем позициям", () => {
    useCartStore.getState().addItem(medovik);
    useCartStore.getState().addItem(napoleon);
    expect(cartCakesTotal(useCartStore.getState().items)).toBe(2200 * 2 + 2400 * 3);
  });

  it("повторное добавление того же товара заменяет вес, а не дублирует строку", () => {
    useCartStore.getState().addItem(medovik);
    useCartStore.getState().addItem({ ...medovik, weightKg: 5 });
    const items = useCartStore.getState().items;
    expect(items).toHaveLength(1);
    expect(items[0].weightKg).toBe(5);
    expect(cartCakesTotal(items)).toBe(2200 * 5);
  });

  it("меняет массу позиции и удаляет её по productId", () => {
    useCartStore.getState().addItem(medovik);
    useCartStore.getState().addItem(napoleon);

    useCartStore.getState().setWeight(medovik.productId, 4.5);
    expect(useCartStore.getState().items[0].weightKg).toBe(4.5);

    useCartStore.getState().removeItem(napoleon.productId);
    const items = useCartStore.getState().items;
    expect(items).toHaveLength(1);
    expect(items[0].slug).toBe("medovik");
    expect(cartCakesTotal(items)).toBe(2200 * 4.5);

    useCartStore.getState().clear();
    expect(useCartStore.getState().items).toHaveLength(0);
    expect(cartCakesTotal([])).toBe(0);
  });
});
describe("срок изготовления корзины", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [] });
  });

  it("берёт максимум сроков по товарам и игнорирует товары без срока", () => {
    const bakingDays = {
      [medovik.productId]: 2,
      [napoleon.productId]: 4,
    };
    expect(cartMaxBakingDays([], bakingDays)).toBe(0);
    expect(cartMaxBakingDays([medovik, napoleon], bakingDays)).toBe(4);
    expect(
      cartMaxBakingDays([medovik, napoleon], { [napoleon.productId]: 1 }),
    ).toBe(1);
  });

  it("замена веса не трогает остальные позиции", () => {
    useCartStore.getState().addItem(medovik);
    useCartStore.getState().addItem(napoleon);
    useCartStore.getState().addItem({ ...medovik, weightKg: 6 });

    const items = useCartStore.getState().items;
    expect(items).toHaveLength(2);
    expect(items[0].weightKg).toBe(6);
    expect(items[1].weightKg).toBe(3);
  });
});
