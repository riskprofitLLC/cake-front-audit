# «Сладкая жизнь» — фронтенд (витрина + кабинеты)

Next.js 16 (App Router) + React 19 + TypeScript strict + Tailwind CSS 4 +
TanStack Query 5 + Zustand 5 + react-hook-form/zod + MSW (мок-режим) +
Vitest. Торты продаются за килограмм, онлайн-оплаты нет: покупатель оставляет
заявку, продавец связывается и согласует предоплату.

## Быстрый старт

```bash
cd front
cp .env.example .env.local   # режим мока включён по умолчанию
npm install
npm run dev                  # http://localhost:5273
```

Порт **5273** занят боевым сервером, который смотрит владелец. Свою dev-копию
поднимайте на другом порту:

```bash
npm run dev -- -p 5274       # http://localhost:5274
```

Проверки перед сдачей:

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npx vitest run      # unit-тесты (jsdom + MSW), БД не нужна
npm run build       # прод-сборка Next, бэкенд не нужен
```

## Режимы API

Переключаются одной переменной, компоненты не меняются:

| `NEXT_PUBLIC_API_MODE` | Поведение |
|---|---|
| `mock` (по умолчанию) | запросы перехватывает MSW: `src/lib/mock/handlers.ts` по контракту, фикстуры в `src/lib/mock/fixtures.ts`. Бэкенд не нужен |
| `live` | запросы уходят на `NEXT_PUBLIC_API_URL` |

В мок-режиме в браузере запросы делаются same-origin (`/api/v1`) — MSW-воркер
перехватывает их без CORS. На сервере и в live используется абсолютный адрес.

## Переменные окружения

| Переменная | Значение | Назначение |
|---|---|---|
| `NEXT_PUBLIC_API_MODE` | `mock` \| `live` | режим API |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4100/api/v1` | адрес бэкенда с префиксом контракта |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:5273` | база для canonical/OG/sitemap |
| `NEXT_PUBLIC_MEDIA_HOST`, `NEXT_PUBLIC_MEDIA_PROTOCOL` | хост silo | разрешённый источник изображений (`next/image`) |

Бэкенд валидирует своё окружение на старте и падает при ошибке — фронтенд этого
не делает, но в live без `NEXT_PUBLIC_API_URL` запросы уйдут на localhost:4100.

Пустой или незаданный `NEXT_PUBLIC_SITE_URL` не ломает сборку: SEO-маршруты и
JSON-LD берут запасной адрес разработки из `src/components/seo/site.ts`.

## SEO

| Маршрут / файл | Что делает |
|---|---|
| `src/app/sitemap.ts` | `/sitemap.xml`: главная, каталог, категории и товары. В мок-режиме строит карту по фикстурам, в live — из API с таймаутом 5 с и деградацией до статических разделов |
| `src/app/robots.ts` | `/robots.txt`: витрину индексируем, `/admin`, `/cabinet`, `/order`, `/login` закрываем; Host для Яндекса |
| `src/app/manifest.ts` | `/manifest.webmanifest`: установка на телефон, цвета шапки браузера, шорткаты |
| `src/components/seo/*` | JSON-LD: Organization + LocalBusiness на главной, Product с ценой за килограмм и рейтингом на карточке товара |

Ограничения, о которых стоит знать:

- картинки в JSON-LD и OG резолвятся в абсолютные адреса через `absoluteUrl()`;
- разметка товара и организации гасит отказ API до «пусто», страница от этого не
  падает; в мок-режиме при полном отсутствии бэкенда разметка берёт фикстуры,
  поэтому structured data присутствует в SSR-HTML и без сервера;
- метаданные карточки товара стримятся: статический сборщик (Lighthouse) может не
  увидеть `<meta name="description">`, хотя тег есть в HTML.

## Доступность

- единый видимый фокус с клавиатуры — глобальный `:focus-visible`
  (`outline: 2px solid var(--color-focus)`), ссылка «К основному содержимому»;
- анимации глушатся `@media (prefers-reduced-motion: reduce)`;
- положительных `tabindex` нет; модальные окна и drawer держат фокус внутри и
  возвращают его на элемент-источник;
- состояния загрузки помечены `aria-busy`, ошибки полей связаны через
  `aria-describedby` / `aria-invalid`.

Контраст текста выдержан не везде: токены `text-muted` / `text-ink-400`
(`#8a6f62`) на тёплых фонах дают ≈4.2:1 при норме 4.5:1 — это известный долг,
правки токенов вынесены за границы этапа полировки.

## Структура

```
src/
  app/
    layout.tsx providers.tsx      шрифты, QueryClient, шапка/подвал витрины
    page.tsx                      главная: hero, категории, популярные, отзывы, FAQ
    cakes/                        каталог и карточка товара (/cakes/[slug])
    order/                        оформление заявки и страница успеха
    login/                        вход покупателя по коду на email
    cabinet/                      кабинет покупателя: список заявок и заявка
    chat/                         переписка покупателя с кондитерской
    admin/                        кабинет продавца: заявки, товары, категории,
                                   отзывы, настройки, переписка (+ /admin/login)
    not-found.tsx error.tsx loading.tsx    состояния 404 / 500 / загрузки
    sitemap.ts robots.ts manifest.ts opengraph-image.tsx   SEO
  components/
    ui/                           дизайн-система: Button, Input, Card, Badge,
                                   Dialog/SideDrawer-хелперы, Toast, Skeleton…
    home/ catalog/ cart/          витрина: секции главной, каталог, корзина
    chat/                         переписка (общая для витрины и кабинета)
    admin/                        кабинет продавца: таблицы, drawer заявки,
                                   формы товара и категорий, модерация отзывов
    cabinet/                      кабинет покупателя: карточки заявок, отзыв,
                                   таймлайн статусов, повтор заказа
    seo/                          JSON-LD и общий источник абсолютных адресов
  lib/api/                        типы контракта и клиенты (axios + fetch-слой)
  lib/mock/                       MSW handlers и фикстуры по контракту
  store/                          zustand persist: сессии покупателя и продавца,
                                   корзина со снапшотом цены
```

Источник правды по API — `/API-CONTRACT.md` в корне репозитория; типы в
`src/lib/api/types.ts` повторяют его.

## Шрифты

Inter и Playfair Display из `next/font/google`: подсеты `latin` + `cyrillic`,
`display: "swap"`, без лишних начертаний — грузятся только использованные.

## Тесты

Тесты лежат рядом с кодом (`*.test.ts(x)`), общие хелперы — в `test/`
(`renderWithProviders`, `mswServer`, мок роутера Next). Мок-режим фиксируется в
конфиге vitest явно.

Порог покрытия (`vitest --coverage`) — **99% по всем метрикам**, одно значение на
все четыре. Фактически:

| Метрика | Факт |
|---|---|
| statements | 100% |
| branches | ~99.9% |
| functions | 100% |
| lines | 100% |

Незакрытые ветки — три защитные проверки в файлах вне зоны полировки:
`components/cart/CartDrawer.tsx`, `components/catalog/Gallery.tsx`,
`components/catalog/RatingSummary.tsx`.

```bash
npx vitest run --coverage     # отчёт в coverage/
```

## Что важно про бизнес-логику

- Итог заявки считает только сервер; фронт показывает присланные суммы.
- Минимальная цена торта — 500 ₽ за кг (проверяется и бэком, и формой).
- Статусы заявки меняются только по таблице переходов контракта; UI дублирует
  её, чтобы скрыть недоступные варианты.
- Даты и время — московские (`Europe/Moscow`).
- Медиа принимаем только со своего хранилища (silo), внешние ссылки — нет.