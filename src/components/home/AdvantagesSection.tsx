import { Leaf, Hand, Sparkles } from "lucide-react";
import { Card, CardDescription, CardTitle } from "@/components/ui/Card";
import { SectionContainer } from "./SectionContainer";

/** Блок УТП: за чем стоят наши торты */
const advantages = [
  {
    icon: Leaf,
    title: "Свежие ингредиенты",
    text:
      "Натуральные сливочное масло и сливки, свежие яйца и сезонные ягоды. " +
      "Без растительных жиров, стабилизаторов и полуфабрикатов.",
  },
  {
    icon: Hand,
    title: "Ручная работа",
    text:
      "Каждый торт собран вручную в небольшой пекарне: ровные коржи, " +
      "аккуратный крем и декор, который держит форму до конца праздника.",
  },
  {
    icon: Sparkles,
    title: "Индивидуальный дизайн",
    text:
      "Оформление под повод: цвет, надпись, декор по вашему фото или пожеланию. " +
      "Согласуем эскиз до начала работы.",
  },
];

/** Секция «Почему мы» на главной */
export function AdvantagesSection() {
  return (
    <SectionContainer
      title="Почему заказывают у нас"
      subtitle="Три принципа, которые не менялись ни для одного торта."
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {advantages.map(({ icon: Icon, title, text }) => (
          <Card
            key={title}
            className="hover:shadow-raised flex flex-col gap-3 transition-shadow"
          >
            <span className="from-blush-100 to-cream-200 rounded-card flex h-12 w-12 items-center justify-center bg-gradient-to-br">
              <Icon className="text-blush-700 h-5 w-5" aria-hidden="true" />
            </span>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{text}</CardDescription>
          </Card>
        ))}
      </div>
    </SectionContainer>
  );
}
