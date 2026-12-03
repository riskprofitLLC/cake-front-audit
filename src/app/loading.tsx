import { Skeleton } from "@/components/ui/Skeleton";

/** Общий скелет загрузки страницы: пока данные и разделы готовятся */
export default function Loading() {
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-6xl px-4 py-10"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="sr-only">Загрузка страницы…</span>
      <Skeleton className="h-10 w-2/3 max-w-sm" />
      <Skeleton className="mt-3 h-4 w-full max-w-xl" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <Skeleton key={item} className="h-64 w-full" />
        ))}
      </div>
    </main>
  );
}