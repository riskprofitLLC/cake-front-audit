import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

/** Единая обёртка секции главной: якорь, заголовок и отступы */
export function SectionContainer({
  id,
  title,
  subtitle,
  action,
  className,
  children,
}: {
  id?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className={cn("mx-auto w-full max-w-6xl px-4 py-12 sm:py-16", className)}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-ink-900 text-h2 font-serif font-bold text-balance">
            {title}
          </h2>
          {subtitle ? (
            <p className="text-muted text-lead mt-2 max-w-2xl">{subtitle}</p>
          ) : null}
        </div>
        {action}
      </div>
      <div className="mt-8">{children}</div>
    </section>
  );
}
