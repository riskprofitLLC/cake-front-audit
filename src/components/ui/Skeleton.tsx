import { cn } from "@/lib/utils/cn";

/** Плейсхолдер загрузки нужной формы */
export function Skeleton({
  className,
  variant = "block",
}: {
  className?: string;
  variant?: "block" | "text" | "circle";
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse bg-cream-200",
        variant === "text" && "h-4 rounded-full",
        variant === "circle" && "rounded-full",
        variant === "block" && "rounded-card",
        className ?? "h-6 w-full",
      )}
    />
  );
}
