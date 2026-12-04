import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

/** Фон секции: чередуем, чтобы главная читалась ритмом полос */
type SectionTone = "plain" | "sunken" | "blush";

const TONES: Record<SectionTone, string> = {
  plain: "",
  sunken: "bg-surface-sunken",
  blush: "bg-blush-mist",
};

/** Единая обёртка секции главной: якорь, заголовок, отступы и фон полосой */
export function SectionContainer({
  id,
  title,
  subtitle,
  action,
  tone = "plain",
  className,
  children,
}: {
  id?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  tone?: SectionTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className={cn(
        "border-line-subtle border-y",
        TONES[tone],
        className,
      )}
    >
      <div className="mx-auto w-full max-w-6xl px-panel py-loose sm:py-loose-lg">
        <div className="flex flex-wrap items-end justify-between gap-snug">
          <div>
            <h2 className="text-espresso font-serif text-h2 font-bold text-balance">
              {title}
            </h2>
            {subtitle ? (
              <p className="text-muted mt-tight max-w-prose text-lead">
                {subtitle}
              </p>
            ) : null}
          </div>
          {action}
        </div>
        <div className="mt-loose">{children}</div>
      </div>
    </section>
  );
}