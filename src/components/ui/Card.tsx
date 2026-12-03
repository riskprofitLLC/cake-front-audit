import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

/** Тёплая карточка: товар, блок кабинета, форма */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-card border border-line-subtle bg-surface p-5 shadow-card",
        className,
      )}
      {...props}
    />
  );
}

/** Заголовок карточки */
export function CardTitle({
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn("font-serif text-h3 font-semibold text-espresso", className)}
      {...props}
    />
  );
}

/** Описание под заголовком карточки */
export function CardDescription({
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("mt-1 text-sm text-muted", className)} {...props} />;
}
