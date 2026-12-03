# Задание: cake frontend — финальный добор редизайна

Проект `/home/pi/www/cake/front`. Редизайн по промту
`/home/pi/www/cake/front/promts/sonnet.md` выполнен четырьмя агентами
(этапы A/B/C/D). Остался хвост — добей его.

## Границы файлов

Тебе принадлежат: `front/src/app/sitemap.ts`, `front/src/app/robots.ts`,
`front/src/components/seo/**`, `front/src/app/order/**`,
`front/src/components/catalog/queries.ts`, `front/src/app/globals.css`
(ТОЛЬКО добавление недостающего токена), `front/src/components/cabinet/RatingStars.tsx`.
Остальное не правй.

## Что сделать

1. **КРИТИЧНО — сборка падает:** `npm run build` роняется в `sitemap.ts`
   с `ECONNREFUSED 127.0.0.1:4100` — сitemap лезет в живой бэкенд даже
   в mock-режиме и без запущенного сервера. Сделай устойчиво:
   в mock-режиме (`NEXT_PUBLIC_API_MODE=mock`) sitemap строится из
   мок-фикстур; в live-режиме — с таймаутом и fallback (пустой/частичный
   sitemap + warn в лог), сборка НЕ должна падать.
2. **Баг №2** (sitemap/site.ts): единый fallback адреса при пустом
   `NEXT_PUBLIC_SITE_URL` — относительные URL и JSON-LD `@id` вида
   `"/#organization"` невалидны.
3. **Баг №9** (`order/success/page.tsx`): fallback Suspense с классом вне
   палитры; защита от прямого захода без параметров.
4. **Баг №16** (`components/catalog/queries.ts`: `useAllProducts` грузит
   до 100 товаров ради границ массы и сроков) — целевой запрос или явный
   лимит с комментарием.
5. **Баг №4** (`RatingStars`: несуществующий токен `text-gold-600`) —
   добавь токен в `@theme` один раз (если агент A его уже добавил —
   проверь и используй).
6. Проверь фактическое состояние багов №10–14, №17 из промта: если
   какой-то не закрыт — опиши точно в отчёте (не правь чужие зоны).

## Требования к качеству

- Комментарии только по-русски, одна строка и по делу.
- Проверяй САМ: `npx tsc --noEmit`, `npm run lint`, `npx vitest run`,
  и главное — `npm run build` БЕЗ запущенного бэкенда должен проходить.
- Коммиты не делай.

## Что вернуть

Отчёт: статус каждого пункта, результаты всех проверок, список реально
незакрытых багов промта с причинами.