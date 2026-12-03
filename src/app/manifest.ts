import type { MetadataRoute } from "next";
import {
  BACKGROUND_COLOR,
  SITE_DESCRIPTION,
  SITE_NAME,
  THEME_COLOR,
} from "@/components/seo/site";

/** Веб-манифест витрины: установка на телефон и цвет шапки браузера */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — торты на заказ`,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    start_url: "/",
    scope: "/",
    display: "standalone",
    lang: "ru",
    background_color: BACKGROUND_COLOR,
    theme_color: THEME_COLOR,
    icons: [
      { src: "/favicon.ico", sizes: "any", type: "image/x-icon" },
      // Пока используем заглушку-логотип; боевые PNG-иконки добавит FE-FUND в public/
      {
        src: "/mock/cake-1.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
    shortcuts: [
      { name: "Каталог тортов", url: "/cakes" },
      { name: "Оформить заявку", url: "/order" },
    ],
  };
}
