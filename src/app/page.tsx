import type { Metadata } from "next";
import { HeroSection } from "@/components/home/HeroSection";
import { AdvantagesSection } from "@/components/home/AdvantagesSection";
import { CategoriesSection } from "@/components/home/CategoriesSection";
import { PopularCakesSection } from "@/components/home/PopularCakesSection";
import { HowToOrderSection } from "@/components/home/HowToOrderSection";
import { FaqSection } from "@/components/home/FaqSection";
import { ReviewsSection } from "@/components/home/ReviewsSection";
import { FinalCtaSection } from "@/components/home/FinalCtaSection";
import { OrganizationJsonLd } from "@/components/seo/OrganizationJsonLd";

export const metadata: Metadata = {
  title: "Сладкая жизнь — торты на заказ из натуральных ингредиентов",
  description:
    "Торты и десерты на заказ из натуральных ингредиентов: цена за килограмм, " +
    "ручная работа, индивидуальный дизайн. Доставка и самовывоз, оплата при получении.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "ru_RU",
    siteName: "Сладкая жизнь",
    title: "Сладкая жизнь — торты на заказ из натуральных ингредиентов",
    description:
      "Каталог тортов на заказ: цена за кг, срок изготовления от 1 дня, " +
      "доставка и самовывоз. Соберите заявку за пару минут.",
    url: "/",
    // OG-картинку не переопределяем: её рисует app/opengraph-image.tsx (баг №1)
  },
};

/** Витрина: hero, УТП, категории, популярные, «как заказать», FAQ, отзывы и CTA */
export default function Home() {
  return (
    <>
      {/* Структурированная разметка организации для поисковиков (F12) */}
      <OrganizationJsonLd />
      <HeroSection />
      {/* Ритм главной: полосы секций чередуют фон, чтобы страница не сливалась */}
      <AdvantagesSection />
      <CategoriesSection />
      <PopularCakesSection />
      <HowToOrderSection />
      <FaqSection />
      <ReviewsSection />
      <FinalCtaSection />
    </>
  );
}
