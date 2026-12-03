# PLAN — frontend «cake» (Next.js 16 App Router)

Ты разрабатываешь витрину и личный кабинет продавца кондитерской: интернет-магазин
тортов, **один продавец**, без платёжной системы (заявки). Web-only; мобильные
приложения — перспектива, поэтому UI строим строго от API-контракта.

**Источник правды по API:** `../API-CONTRACT.md` — читай первым делу.
Бэкенд пишется параллельно; до его готовности работаем на моках.

## Стек и порты

Next.js 16 (App Router) + React 19 + TypeScript strict + Tailwind CSS 4 +
TanStack Query 5 + Zustand 5 + react-hook-form + zod + axios + lucide-react.
Dev-порт: **5273** (5173 занят kindis.kids).

## Структура

```
front/
  .env.example   # NEXT_PUBLIC_API_MODE=mock|live, NEXT_PUBLIC_API_URL=http://localhost:4100/api/v1
  next.config.ts # images remotePatterns под хранилище фото
  src/
    app/
      layout.tsx                    # шрифты, QueryClient-провайдер, Header/Footer
      page.tsx                      # витрина: hero, УТП, категории, популярные, «как заказать»
      cakes/page.tsx                # каталог: поиск, фильтр категории, сортировка, пагинация
      cakes/[slug]/page.tsx         # карточка: галерея, выбор веса→цены, в корзину
      order/page.tsx                # форма заявки → POST /orders → редирект на success
      order/success/page.tsx        # номер заявки и дальнейшие шаги
      admin/login/page.tsx          # вход продавца (токен в zustand persist)
      admin/layout.tsx              # защищённый лейаут кабинета (без токена → /admin/login)
      admin/page.tsx                # дашборд заказов: счётчики статусов, таблица+фильтр,
                                    #   смена статуса по таблице переходов из контракта
      admin/products/page.tsx       # список товаров (вкл. черновики), кнопка «новый»
      admin/products/[id]/page.tsx  # редактор: поля, варианты веса/цены repeater'ом,
                                    #   загрузка фото через POST /admin/uploads с превью и сортировкой
      admin/categories/page.tsx     # CRUD категорий инлайн-модалками
    components/ui/                  # Button Input Select Textarea Card Badge Skeleton Dialog Toast
                                    #   Label PriceTag StatusBadge ImageWithFallback EmptyState
                                    #   ConfirmDialog Spinner Pagination Checkbox RadioGroup Tabs FieldError
    components/layout/              # Header Logo Nav MobileMenu Footer ContactsBlock Breadcrumbs Section Container Heading
    components/catalog/             # ProductCard ProductGrid CategoryChips SortSelect SearchInput Gallery Thumbnails WeightSelector QuantityPicker AddToCartButton RelatedProducts SpecsTable PriceRangeFilter etc.
    components/cart/                # CartDrawer CartItemList CartSummary MiniCartBadge etc.
    components/admin/               # StatsCards OrdersTable OrderDetailsDrawer StatusSelect ProductsTable ProductForm VariantsRepeater ImageUploader CategoriesTable LoginForm ProtectedRoute etc.
    lib/api/client.ts               # axios instance baseURL из env interceptors attach Bearer refresh on 401 retry once then logout redirect login etc.
    lib/api/types.ts                # типы строго по API-CONTRACT.md ProductCard ProductDetail CategoryItem CreateOrderDto CreateOrderResponse AdminOrderItem AuthUser UploadResponse etc.
    lib/api/queries/*.ts            # TanStack Query hooks useProducts useProduct useCategories useCreateOrder useAdminOrders useAdminProducts mutations etc.
    lib/mock/handlers.ts            # MSW handlers по контракту + фикстуры; auth принимает
                                    #   любые креды; режим мок/live переключается env-флагом
    store/auth.ts                   # zustand persist: токен + user; hydrate-safe ( mounted-флаг )
    store/cart.ts                   # корзина: items[{productId, variantId, qty}] + снапшот цены/названия
```

## Этапы

**F0. Каркас.** Next.js 16 App Router, TS strict, Tailwind 4, eslint/prettier,
`.env.example` с `NEXT_PUBLIC_API_MODE=mock`, dev-порт 5273.
`lib/api/client.ts` + `types.ts` по контракту; `QueryClientProvider` в layout.

**F1. UI-кит.** Базовые компоненты из `components/ui/` (см. структуру) —
единый стиль: тёплая палитра (крем/розовое/золото), серифные заголовки,
sans текст, focus-visible, prefers-reduced-motion.

**F2. Каркас витрины.** Header (лого, навигация, телефон-CTA), Footer (контакты,
часы работы, соцсети), MobileMenu, адаптив sm/md/lg/xl.

**F3. Главная.** Hero с CTA в каталог; блоки УТП; сетка категорий;
популярные торты (top-N по sortOrder); «как заказать» шагами; FAQ (аккордеон);
отзывы — статичная заглушка. SEO: metadata + OG.

**F4. Каталог `/cakes`.** Поиск с дебаунсом, чипы категорий, сортировка
(newest|priceAsc|priceDesc), пагинация или «показать ещё», скелетоны загрузки,
пустое состояние «ничего не найдено».

**F5. Карточка товара `/cakes/[slug]`.** Галерея (фото + нативный `<video>`
с нашего видеохранилища, poster из первого фото),
поле массы в кг с шагом 0.5 и границами min/max товара → итоговая цена
пересчитывается на лету (цена за кг × масса), спецификация (начинка,
минимальный срок изготовления), QuantityPicker, «в корзину», кнопка
«Задать вопрос» (импорт компонента из components/chat — одна строка,
сам компонент делает FE-CHAT), связанные товары. `generateMetadata` для SEO.

**F6. Корзина и заявка.** CartDrawer (список, +/-/qty по массе, удаление,
сумма); `/order` — форма: имя; телефон (паттерн из контракта); канал связи
radio; способ получения radio (курьер/самовывоз) — при курьере появляется
адрес (обязателен), при самовывозе скрывается и показывается адрес пункта
из настроек; дата получения — календарь с недоступными датами раньше
today+bakingDays (максимум по товарам корзины); интервал доставки —
radio из `deliverySlots` настроек; надпись на торте отдельным полем;
комментарий?; согласие на обработку данных (обязательно).
Валидация zod-схемой, зеркалящей контракт.
Заказ без регистрации: форма содержит email среди прочих полей; аккаунт
создаётся автоматически. Submit → POST /orders → `/order/success` с номером
заявки, итоговой суммой и суммой предоплаты; корзина чистится только после
успешного ответа. На success-странице — предложение открыть кабинет
(вход по коду на email). Ошибки сервера маппятся по полям.

**F7. Вход продавца `/admin/login`.** Форма → POST /auth/login → токен в
zustand persist; редирект в кабинет; 401 → «неверный логин или пароль».

**F8. Дашборд заказов `/admin`.** Карточки-счётчики по статусам + выручка
(DONE за месяц); таблица: номер, клиент, телефон (tel:-ссылка), канал,
желаемая дата, создана, статус-бейдж; фильтр по статусу табами; поиск по
номеру/имени; пагинация. Смена статуса — дропдаун строго по таблице переходов
из контракта (недоступные варианты скрыты). Детали заявки — drawer с составом; возможность прикрепить фото
(загрузка через POST /admin/uploads, привязка к заявке).

**F9. Товары `/admin/products`.** Таблица: превью, название, категория,
цена за кг, опубликован/архив; действия: редактировать, архивировать
(ConfirmDialog). Редактор: базовые поля; цена за кг с валидацией ≥500
(та же граница что на бэкенде); границы массы min/max; загрузка фото
и видео через POST /admin/uploads с превью, сортировкой стрелками
и удалением (лимиты: фото 20 МБ, видео 300 МБ — показываем до загрузки);
черновик сохраняется без публикации.
Несохранённые изменения → предупреждение при уходе со страницы.

**F10. Категории `/admin/categories`.** Таблица + инлайн-модалка создания/
правки; удаление блокируется при наличии товаров (409 → внятное сообщение).

**F11. Моки до готовности бэка.** MSW-handlers на все эндпоинты контракта +
фикстуры (3 категории, ~8 товаров с вариантами и фото-заглушками, несколько
заявок в разных статусах). `NEXT_PUBLIC_API_MODE=mock|live` переключает режим.
Когда бэк готов — флаг в `live`, компоненты не трогаем.

**F12. SEO и доступность.** JSON-LD (Product/Organization), sitemap.xml,
robots.txt, favicon/manifest; alt у всех фото; семантические теги и landmarks;
skip-link; клавиатурная навигация; Lighthouse ≥ 90 по accessibility/SEO/best-practices.

## Дробление на параллельные треки

Всего до 8 агентов одновременно; frontend занимает максимум **4**.
Пока не готов `FE-FUND`, остальные фронтовые треки не стартуют.

| Трек | Владелец файлов | Этапы |
|---|---|---|
| **FE-FUND** ⛔ блокирует остальных | package.json next.config.ts tsconfig eslint prettier .env.example src/app/layout.tsx src/lib/api/** src/store/** src/components/ui/** целиком + базовые ProductCard и ProductGrid в components/catalog/ + экран входа покупателя src/app/login/** | F0+F1+F11+F14 |
| **FE-VITRINA** | src/app/page.tsx + файлы секций главной в components/home/** (Header/Footer/MobileMenu наполняет внутри своих файлов; общие ui-компоненты только использует, не правит) | F2+F3 |
| **FE-CATALOG-CART** | src/app/cakes/** src/app/order/** src/components/catalog/** кроме ProductCard и ProductGrid src/components/cart/** | F4+F5+F6 |
| **FE-CABINET** | src/app/admin/** кроме папки chats src/components/admin/** кроме папки chat | F7..F10 |
| **FE-CHAT** | src/app/chat/** (страница диалога покупателя) src/components/chat/** целиком src/app/admin/chats/** src/components/admin/chat/** целиком | F13 |
| **FE-CUST** ⏳ добор после волны 2 свободным агентом | src/app/cabinet/** src/components/cabinet/** src/app/admin/reviews/** src/components/admin/reviews/** целиком | F15 |

- Комментарии в коде — только русским языком, одна строка и только по делу.
- Имена переменных и функций — английские.
- Коммиты только по прямой команде оператора.
- После каждого этапа проверяй сам: `npm run build` + dev-сервер + обход ключевых сценариев в браузере (playwright/chrome-devtools MCP) — не жди указаний.
- Ошибки сервера показывай пользователю понятно (русский текст), детали — в лог.
- Не согласен с решением — возражай и аргументируй, не поддакивай молча.

Как избежать конфликтов:

- `layout.tsx`, `lib/api/**`, `store/**`, `components/ui/**` — только FUND.
  Остальные треки импортируют готовое и НЕ правят эти файлы. Нужен новый
  вариант поведения общего ui-компонента → оборачиваешь в свой файл,
  сигнатуру общего не меняешь (иначе ломаешь соседний трек).
- `ProductCard`/`ProductGrid` делает FUND как базовые по типам контракта;
  CATALOG-CART их дополняет через свои файлы (обёртки, фильтры), не переписывая.
- Граница FE-CHAT ↔ FE-CATALOG-CART: CHAT делает компонент
  `AskQuestionButton` в components/chat; CATALOG-CART вставляет его на
  страницу торта одной строкой импорта и файл components/chat не трогает.
- SEO (F12) — финальная фаза: metadata/sitemap/robots/manifest добавляет
  FUND или свободный агент ПОСЛЕ готовности страничных треков; право
  собственности на page.tsx временно переходит к нему по завершении трека.
- `package.json`, lockfile, next.config — только FUND. Новый пакет нужен →
  сообщи оператору, ставит FUND.

**F14. Вход покупателя (`/login`, делает FE-FUND как инфраструктура).**
Поле email → `POST /auth/customer/request-code` → поле кода →
`POST /auth/customer/verify-code` → токен покупателя в zustand persist.
Экраны-заглушки «код отправлен на email» с возможностью повторной отправки.
Хуки `useCustomerAuth` экспортирует FUND; CATALOG-CART и CHAT только используют.

**F15. Кабинет покупателя.** `/cabinet` (вход по коду на email): список его
заявок со статусами и суммами; детали заявки с составом, фото готового
торта и оставленным отзывом; отмена своей заявки (кнопка по правилам
статусов из контракта); «заказать снова» — состав прошлой заявки в корзину;
форма отзыва (оценка + текст) для выполненной заявки.
Раздел «Отзывы» в кабинете продавца (`/admin/reviews`): список PENDING,
одобрение/отклонение; одобренные видны на страницах тортов.
Настройки кабинета += управление интервалами доставки (`deliverySlots`).

## Правила работы

- Комментарии в коде — только русским языком, одна строка и только по делу.
- Имена переменных и функций — английские.
- Коммиты только по прямой команде оператора.
- После каждого этапа проверяй сам: `npm run build` + dev-сервер + обход ключевых сценариев в браузере (playwright/chrome-devtools MCP) — не жди указаний.
- Ошибки сервера показывай пользователю понятно (русский текст), детали — в лог.
- Не согласен с решением — возражай и аргументируй, не поддакивай молча.

**F13. Переписка (чат).** Покупатель: кнопка «Задать вопрос» на странице
торта → если не вошёл, редирект на `/login` → после входа страница своего
диалога `/chat` с историей сообщений и полем ввода (GET/POST `/chats/my/messages`,
диалог привязан к аккаунту — отдельный dialogId не нужен).
Кабинет продавца: раздел «Переписка» — список диалогов со счётчиком
непрочитанных, email покупателя и временем последнего сообщения; окно диалога
с историей и ответом; непрочитанные визуально выделены.
