"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./Button";

/** Постраничная навигация списков */
export function Pagination({
  page,
  total,
  limit,
  onPageChange,
}: {
  page: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (pages <= 1) return null;

  return (
    <nav
      aria-label="Постраничная навигация"
      className="flex items-center justify-center gap-3"
    >
      <Button
        variant="secondary"
        size="sm"
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft className="h-4 w-4" />
        Назад
      </Button>
      <span className="text-sm text-muted">
        Страница {page} из {pages}
      </span>
      <Button
        variant="secondary"
        size="sm"
        type="button"
        disabled={page >= pages}
        onClick={() => onPageChange(page + 1)}
      >
        Вперёд
        <ChevronRight className="h-4 w-4" />
      </Button>
    </nav>
  );
}
