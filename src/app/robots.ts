import type { MetadataRoute } from "next";
import { SITE_URL } from "@/components/seo/site";

// Fallback на адрес разработки живёт в components/seo/site.ts — один источник для всех SEO-маршрутов
const siteOrigin = SITE_URL;

/** Роботам: витрину индексируем, кабинеты и форму заявки закрываем */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/cabinet", "/order", "/login"],
      },
    ],
    sitemap: `${siteOrigin}/sitemap.xml`,
    // Директива Яндекса: главное зеркало сайта
    host: new URL(siteOrigin).host,
  };
}
