import type {
  AdminOrderItem,
  AdminProductCard,
  ReviewStatus,
  Category,
  ChatMessage,
  MyOrderDetail,
  ProductDetail,
} from "@/lib/api/types";

/** Фикстуры мок-режима: каталог, настройки, заявки, переписка */

export const mockCategories: Category[] = [
  { id: "11111111-1111-4111-8111-111111111111", slug: "torty", title: "Торты", sortOrder: 1 },
  {
    id: "22222222-2222-4222-8222-222222222222",
    slug: "pirozhnye",
    title: "Пирожные и капкейки",
    sortOrder: 2,
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    slug: "podarochnye",
    title: "Подарочные наборы",
    sortOrder: 3,
  },
];

const photo = (n: number) => `/mock/cake-${n}.svg`;

interface Seed {
  slug: string;
  title: string;
  description: string;
  categorySlug: string;
  pricePerKg: string;
  minWeightKg: string | null;
  maxWeightKg: string | null;
  bakingDays: number;
  prepaymentPercent: number | null;
  isPublished: boolean;
  archived?: boolean;
  sortOrder: number;
}

const seeds: Seed[] = [
  {
    slug: "medovik",
    title: "Медовик классический",
    description:
      "Тонкие медовые коржи со сметанным кремом. Классический рецепт, " +
      "безопасен для детей, не приторно сладкий.",
    categorySlug: "torty",
    pricePerKg: "2200.00",
    minWeightKg: "2.00",
    maxWeightKg: "8.00",
    bakingDays: 2,
    prepaymentPercent: null,
    isPublished: true,
    sortOrder: 1,
  },
  {
    slug: "napoleon",
    title: "Наполеон",
    description:
      "Многослойный торт из заварного теста с кремом на основе сливочного масла. " +
      "Прокалывается ночью в холоде — заказывайте заранее.",
    categorySlug: "torty",
    pricePerKg: "2400.00",
    minWeightKg: "2.00",
    maxWeightKg: "10.00",
    bakingDays: 3,
    prepaymentPercent: null,
    isPublished: true,
    sortOrder: 2,
  },
  {
    slug: "krasnyj-barhat",
    title: "Красный бархат",
    description:
      "Красный бисквит с кремом-чизом и лёгкой ванильной ноткой. " +
      "Оформление кремом или ягодным декором — на ваш выбор.",
    categorySlug: "torty",
    pricePerKg: "2800.00",
    minWeightKg: "2.50",
    maxWeightKg: "9.00",
    bakingDays: 3,
    prepaymentPercent: 50,
    isPublished: true,
    sortOrder: 3,
  },
  {
    slug: "trufelnyj-tort",
    title: "Шоколадный трюфельный",
    description:
      "Тёмный шоколад, какао-бисквит и ганаш. Для взрослых: без излишней сладости, " +
      "с выраженным вкусом какао.",
    categorySlug: "torty",
    pricePerKg: "3200.00",
    minWeightKg: "2.00",
    maxWeightKg: "7.00",
    bakingDays: 3,
    prepaymentPercent: null,
    isPublished: true,
    sortOrder: 4,
  },
  {
    slug: "kapkejki-assorti",
    title: "Капкейки ассорти",
    description:
      "Шесть капкейков в одной упаковке: ваниль, шоколад, лимон. " +
      "Вес указан за всю упаковку.",
    categorySlug: "pirozhnye",
    pricePerKg: "1900.00",
    minWeightKg: "1.00",
    maxWeightKg: "5.00",
    bakingDays: 1,
    prepaymentPercent: null,
    isPublished: true,
    sortOrder: 5,
  },
  {
    slug: "chizkeik-nyu-jork",
    title: "Чизкейк Нью-Йорк",
    description:
      "Плотный сливочный чизкейк на песочной основе. Вес указан за торт целиком, " +
      "нарезка по вашему запросу.",
    categorySlug: "pirozhnye",
    pricePerKg: "2600.00",
    minWeightKg: "1.50",
    maxWeightKg: "6.00",
    bakingDays: 2,
    prepaymentPercent: null,
    isPublished: true,
    sortOrder: 6,
  },
  {
    slug: "nabor-sladkij-stol",
    title: "Набор «Сладкий стол»",
    description:
      "Подарочная коробка из девяти мини-десертов: макаронс, эклеры, трайфлы. " +
      "Оформление лентой и открыткой — бесплатно.",
    categorySlug: "podarochnye",
    pricePerKg: "3400.00",
    minWeightKg: "1.00",
    maxWeightKg: "4.00",
    bakingDays: 2,
    // Свой процент предоплаты — проверка расчёта по позициям в моке
    prepaymentPercent: 100,
    isPublished: true,
    sortOrder: 7,
  },
  {
    slug: "bezejnyj-desert",
    title: "Безе с лаймом (черновик)",
    description:
      "Черновик: торт из безе со сливочным кремом и лаймом. Пока не опубликован — " +
      "виден только продавцу.",
    categorySlug: "torty",
    pricePerKg: "2100.00",
    minWeightKg: null,
    maxWeightKg: null,
    bakingDays: 2,
    prepaymentPercent: null,
    isPublished: false,
    sortOrder: 8,
  },
];

const catBySlug = new Map(mockCategories.map((c) => [c.slug, c]));

/** Настройки витрины и кабинета из контракта */
export const mockSettings = {
  deliveryPrice: "300.00",
  prepaymentDefaultPercent: "50",
  prepaymentDefaultPercentNumber: 50,
  pickupAddress: "Москва, ул. Пекарская, 7 (пункт самовывоза, ежедневно 9:00–20:00)",
  deliverySlots: ["10–12", "12–14", "14–16", "16–18", "18–20"],
};

/** Полноценные товары мока с флагами публикации (черновики видит только кабинет) */
export const mockProducts: AdminProductCard[] = seeds.map((s, i) => {
  const category = catBySlug.get(s.categorySlug)!;
  return {
    id: `aaaaaaaa-aaaa-4aaa-8aaa-${String(i + 1).padStart(12, "0")}`,
    slug: s.slug,
    title: s.title,
    category: { id: category.id, slug: category.slug, title: category.title },
    coverUrl: photo((i % 6) + 1),
    pricePerKg: s.pricePerKg,
    minWeightKg: s.minWeightKg,
    maxWeightKg: s.maxWeightKg,
    bakingDays: s.bakingDays,
    effectivePrepaymentPercent:
      s.prepaymentPercent ?? mockSettings.prepaymentDefaultPercentNumber,
    isPublished: s.isPublished,
    archived: s.archived ?? false,
  };
});

/** Карточки товаров: описание, медиа и одобренные отзывы */
export const mockProductDetails: Record<string, ProductDetail> = Object.fromEntries(
  seeds.map((s, i) => {
    const card = mockProducts[i];
    return [
      s.slug,
      {
        ...card,
        description: s.description,
        media: [
          { id: `m-${i}-1`, url: photo((i % 6) + 1), mediaType: "PHOTO", sortOrder: 1 },
          { id: `m-${i}-2`, url: photo(((i + 1) % 6) + 1), mediaType: "PHOTO", sortOrder: 2 },
          { id: `m-${i}-3`, url: photo(((i + 2) % 6) + 1), mediaType: "PHOTO", sortOrder: 3 },
        ],
        reviews:
          i < 3
            ? [
                {
                  id: `r-${i}-1`,
                  rating: 5,
                  text: "Заказывали на день рождения — все в восторге, вкус нежный.",
                  customerName: "Ольга",
                  createdAt: "2026-11-14T10:20:00.000Z",
                },
              ]
            : [],
      },
    ];
  }),
);

/** Заявки покупателя anna@example.com в разных статусах */
export const mockMyOrders: MyOrderDetail[] = [
  {
    id: "o-1001",
    number: 1001,
    status: "DONE",
    customerName: "Анна",
    phone: "+7 916 555-11-22",
    contactMethod: "PHONE",
    deliveryMethod: "DELIVERY",
    address: "Москва, ул. Тверская, 12, кв. 5",
    desiredDate: "2026-11-20",
    deliverySlot: "12–14",
    inscription: "С днём рождения!",
    comment: "Позвонить за час до доставки",
    totalPrice: "4700.00",
    deliveryPrice: "300.00",
    prepaymentAmount: "2200.00",
    createdAt: "2026-11-17T09:15:00.000Z",
    items: [
      {
        productId: mockProducts[0].id,
        productTitle: "Медовик классический",
        weightKg: "2.00",
        pricePerKg: "2200.00",
        lineTotal: "4400.00",
        prepaymentPercent: 50,
      },
    ],
    photos: [{ url: photo(1) }],
    review: {
      id: "rev-1",
      orderId: "o-1001",
      rating: 5,
      text: "Очень вкусный торт, гости были довольны!",
      status: "APPROVED",
      createdAt: "2026-11-22T12:00:00.000Z",
    },
  },
  {
    id: "o-1002",
    number: 1002,
    status: "IN_PROGRESS",
    customerName: "Анна",
    phone: "+7 916 555-11-22",
    contactMethod: "TELEGRAM",
    deliveryMethod: "PICKUP",
    address: null,
    desiredDate: "2026-12-05",
    deliverySlot: "16–18",
    inscription: null,
    comment: null,
    totalPrice: "5750.00",
    deliveryPrice: "0.00",
    prepaymentAmount: "2875.00",
    createdAt: "2026-12-01T18:40:00.000Z",
    items: [
      {
        productId: mockProducts[1].id,
        productTitle: "Наполеон",
        weightKg: "2.00",
        pricePerKg: "2400.00",
        lineTotal: "4800.00",
        prepaymentPercent: 50,
      },
      {
        productId: mockProducts[4].id,
        productTitle: "Капкейки ассорти",
        weightKg: "0.50",
        pricePerKg: "1900.00",
        lineTotal: "950.00",
        prepaymentPercent: 50,
      },
    ],
    photos: [],
    review: null,
  },
  {
    id: "o-1003",
    number: 1003,
    status: "NEW",
    customerName: "Анна",
    phone: "+7 916 555-11-22",
    contactMethod: "WHATSAPP",
    deliveryMethod: "DELIVERY",
    address: "Москва, Ленинский проспект, 45",
    desiredDate: "2026-12-10",
    deliverySlot: "10–12",
    inscription: "Юля, с любовью",
    comment: null,
    totalPrice: "7300.00",
    deliveryPrice: "300.00",
    prepaymentAmount: "3500.00",
    createdAt: "2026-12-02T07:05:00.000Z",
    items: [
      {
        productId: mockProducts[2].id,
        productTitle: "Красный бархат",
        weightKg: "2.50",
        pricePerKg: "2800.00",
        lineTotal: "7000.00",
        prepaymentPercent: 50,
      },
    ],
    photos: [],
    review: null,
  },
];

/** Заявки для кабинета продавца (все покупатели, разные статусы) */
export const mockAdminOrders: AdminOrderItem[] = [
  {
    id: "o-1001",
    number: 1001,
    customerName: "Анна",
    phone: "+7 916 555-11-22",
    contactMethod: "PHONE",
    deliveryMethod: "DELIVERY",
    address: "Москва, ул. Тверская, 12, кв. 5",
    desiredDate: "2026-11-20",
    deliverySlot: "12–14",
    inscription: "С днём рождения!",
    comment: "Позвонить за час до доставки",
    status: "DONE",
    totalPrice: "4700.00",
    deliveryPrice: "300.00",
    prepaymentAmount: "2200.00",
    createdAt: "2026-11-17T09:15:00.000Z",
    items: [
      {
        productTitle: "Медовик классический",
        weightKg: "2.00",
        pricePerKg: "2200.00",
        lineTotal: "4400.00",
        prepaymentPercent: 50,
      },
    ],
  },
  {
    id: "o-1002",
    number: 1002,
    customerName: "Анна",
    phone: "+7 916 555-11-22",
    contactMethod: "TELEGRAM",
    deliveryMethod: "PICKUP",
    address: null,
    desiredDate: "2026-12-05",
    deliverySlot: "16–18",
    inscription: null,
    comment: null,
    status: "IN_PROGRESS",
    totalPrice: "5750.00",
    deliveryPrice: "0.00",
    prepaymentAmount: "2875.00",
    createdAt: "2026-12-01T18:40:00.000Z",
    items: [
      {
        productTitle: "Наполеон",
        weightKg: "2.00",
        pricePerKg: "2400.00",
        lineTotal: "4800.00",
        prepaymentPercent: 50,
      },
      {
        productTitle: "Капкейки ассорти",
        weightKg: "0.50",
        pricePerKg: "1900.00",
        lineTotal: "950.00",
        prepaymentPercent: 50,
      },
    ],
  },
  {
    id: "o-1003",
    number: 1003,
    customerName: "Анна",
    phone: "+7 916 555-11-22",
    contactMethod: "WHATSAPP",
    deliveryMethod: "DELIVERY",
    address: "Москва, Ленинский проспект, 45",
    desiredDate: "2026-12-10",
    deliverySlot: "10–12",
    inscription: "Юля, с любовью",
    comment: null,
    status: "NEW",
    totalPrice: "7300.00",
    deliveryPrice: "300.00",
    prepaymentAmount: "3500.00",
    createdAt: "2026-12-02T07:05:00.000Z",
    items: [
      {
        productTitle: "Красный бархат",
        weightKg: "2.50",
        pricePerKg: "2800.00",
        lineTotal: "7000.00",
        prepaymentPercent: 50,
      },
    ],
  },
  {
    id: "o-1004",
    number: 1004,
    customerName: "Мария",
    phone: "+7 903 777-45-10",
    contactMethod: "PHONE",
    deliveryMethod: "PICKUP",
    address: null,
    desiredDate: "2026-12-08",
    deliverySlot: "14–16",
    inscription: null,
    comment: "Без орехов, пожалуйста",
    status: "CONFIRMED",
    totalPrice: "5200.00",
    deliveryPrice: "0.00",
    prepaymentAmount: "2600.00",
    createdAt: "2026-12-02T08:30:00.000Z",
    items: [
      {
        productTitle: "Чизкейк Нью-Йорк",
        weightKg: "2.00",
        pricePerKg: "2600.00",
        lineTotal: "5200.00",
        prepaymentPercent: 50,
      },
    ],
  },
  {
    id: "o-1005",
    number: 1005,
    customerName: "Игорь",
    phone: "+7 925 111-90-03",
    contactMethod: "TELEGRAM",
    deliveryMethod: "DELIVERY",
    address: "Москва, Профсоюзная улица, 3",
    desiredDate: "2026-12-12",
    deliverySlot: "18–20",
    inscription: null,
    comment: null,
    status: "READY",
    totalPrice: "6700.00",
    deliveryPrice: "300.00",
    prepaymentAmount: "3200.00",
    createdAt: "2026-12-02T09:10:00.000Z",
    items: [
      {
        productTitle: "Шоколадный трюфельный",
        weightKg: "2.00",
        pricePerKg: "3200.00",
        lineTotal: "6400.00",
        prepaymentPercent: 50,
      },
    ],
  },
  {
    id: "o-1006",
    number: 1006,
    customerName: "Ольга",
    phone: "+7 999 321-55-67",
    contactMethod: "PHONE",
    deliveryMethod: "PICKUP",
    address: null,
    desiredDate: "2026-11-28",
    deliverySlot: "12–14",
    inscription: null,
    comment: null,
    status: "CANCELLED",
    totalPrice: "1900.00",
    deliveryPrice: "0.00",
    prepaymentAmount: "950.00",
    createdAt: "2026-11-25T11:00:00.000Z",
    items: [
      {
        productTitle: "Капкейки ассорти",
        weightKg: "1.00",
        pricePerKg: "1900.00",
        lineTotal: "1900.00",
        prepaymentPercent: 50,
      },
    ],
  },
];

/** Переписка покупателя anna@example.com */
export const mockChatMessages: ChatMessage[] = [
  {
    id: "msg-1",
    author: "CUSTOMER",
    text: "Здравствуйте! Можно сделать надпись на торте другой краской?",
    createdAt: "2026-12-01T19:00:00.000Z",
  },
  {
    id: "msg-2",
    author: "SELLER",
    text: "Добрый день! Да, конечно, любой цвет из каталога — скажите какой.",
    createdAt: "2026-12-01T19:25:00.000Z",
  },
];

/** Отзывы для модерации в кабинете продавца */
export const mockAdminReviews: {
  id: string;
  orderId: string;
  rating: number;
  text: string;
  status: ReviewStatus;
  customerEmail: string;
  productTitle: string;
  createdAt: string;
}[] = [
  {
    id: "rev-1",
    orderId: "o-1001",
    rating: 5,
    text: "Очень вкусный торт, гости были довольны!",
    status: "APPROVED",
    customerEmail: "anna@example.com",
    productTitle: "Медовик классический",
    createdAt: "2026-11-22T12:00:00.000Z",
  },
  {
    id: "rev-2",
    orderId: "o-1004",
    rating: 4,
    text: "Чизкейк понравился, но хотелось бы больше ягод.",
    status: "PENDING",
    customerEmail: "maria@example.com",
    productTitle: "Чизкейк Нью-Йорк",
    createdAt: "2026-12-02T10:15:00.000Z",
  },
];

/** Диалоги для раздела «Переписка» кабинета продавца */
export const mockAdminChats = [
  {
    dialogId: "d-1",
    customerEmail: "anna@example.com",
    customerName: "Анна",
    lastMessageAt: "2026-12-01T19:25:00.000Z",
    unreadCount: 1,
  },
];
