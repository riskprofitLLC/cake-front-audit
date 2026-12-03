import { cn } from "@/lib/utils/cn";

/** Декоративная иллюстрация пустого состояния: тарелка с десертом */
export function EmptyStateIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      role="presentation"
      aria-hidden="true"
      className={cn("h-24 w-24", className)}
    >
      <circle cx="60" cy="62" r="46" fill="var(--color-cream-200)" />
      <circle cx="60" cy="62" r="34" fill="var(--color-surface)" />
      <path
        d="M42 66h36l-4 18a6 6 0 0 1-6 5H52a6 6 0 0 1-6-5Z"
        fill="var(--color-blush-200)"
      />
      <path
        d="M60 26c7 6 12 10 12 16a12 12 0 0 1-24 0c0-6 5-10 12-16Z"
        fill="var(--color-gold-300)"
      />
      <circle cx="60" cy="46" r="4" fill="var(--color-blush-500)" />
    </svg>
  );
}
