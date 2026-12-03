/** Базовый адрес витрины из окружения: общий источник для sitemap, robots, manifest и JSON-LD */
const RAW_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "";

// Единый запасной адрес разработки: без него sitemap отдаёт относительные URL,
// а JSON-LD получает невалидные @id вида "/#organization"
export const DEV_SITE_URL = "http://localhost:5273";

export const SITE_URL = RAW_SITE_URL.replace(/\/+$/, "") || DEV_SITE_URL;

export const SITE_NAME = "Сладкая жизнь";

export const SITE_DESCRIPTION =
  "Торты и десерты на заказ из натуральных ингредиентов: цена за килограмм, " +
  "ручная работа, индивидуальный дизайн. Доставка и самовывоз, оплата при получении.";

/** Тёплые тона палитры витрины (cream-100 из globals.css) */
export const THEME_COLOR = "#fbf3e7";
export const BACKGROUND_COLOR = "#fffcf7";

/** Абсолютный адрес страницы или файла внутри сайта */
export function absoluteUrl(path: string): string {
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${suffix}`;
}
