import { cn } from "@/lib/utils/cn";

/** Индикатор загрузки; decorative — когда загрузку уже сообщает сама кнопка */
export function Spinner({
  className,
  decorative = false,
}: {
  className?: string;
  decorative?: boolean;
}) {
  return (
    <span
      role={decorative ? "presentation" : "status"}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : "Загрузка"}
      className={cn(
        "inline-block animate-spin rounded-full border-2 border-current border-t-transparent",
        className ?? "h-5 w-5",
      )}
    />
  );
}
