import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { CakeIllustration } from "./illustrations";

/** Финальный призыв: каталог и связь с продавцом */
export function FinalCtaSection() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:py-20">
      <div className="border-line-subtle from-blush-100 via-cream-100 to-cream-50 rounded-panel shadow-card relative overflow-hidden border bg-gradient-to-br px-6 py-10 text-center sm:px-12 sm:py-14">
        <CakeIllustration className="text-blush-deep/20 pointer-events-none absolute -bottom-loose -left-loose h-40 w-40" />
        <CakeIllustration className="text-blush-deep/20 pointer-events-none absolute -top-loose -right-loose h-48 w-48 rotate-12" />
        <div className="relative mx-auto max-w-2xl">
          <h2 className="text-espresso font-serif text-display font-bold text-balance">
            Соберём торт под ваш повод
          </h2>
          <p className="text-muted mt-snug text-lead">
            Выберите торт в каталоге, укажите массу и дату — остальное обсудим в
            переписке. Онлайн-оплаты нет, предоплату согласуете напрямую с
            продавцом.
          </p>
          <div className="mt-loose flex flex-wrap items-center justify-center gap-snug">
            <Link href="/cakes" className={buttonVariants({ size: "lg" })}>
              Выбрать торт
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/chat"
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Задать вопрос
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
