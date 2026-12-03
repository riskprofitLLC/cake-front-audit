"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Expand, Play } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { cn } from "@/lib/utils/cn";
import type { ProductMedia } from "@/lib/api/types";

// Кнопка навигации поверх превью
const navButtonClass =
  "absolute top-1/2 flex h-9 w-9 -translate-y-1/2 items-center " +
  "justify-center rounded-full bg-white/90 text-ink-700 shadow " +
  "transition-transform hover:bg-white active:scale-95";

/** Галерея товара: превью, миниатюры, стрелки и полноэкранный просмотр */
export function Gallery({ media }: { media: ProductMedia[] }) {
  const sorted = [...media].sort((a, b) => a.sortOrder - b.sortOrder);
  const [activeId, setActiveId] = useState(sorted[0]?.id);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const activeIndex = sorted.findIndex((item) => item.id === activeId);
  const active = sorted[activeIndex === -1 ? 0 : activeIndex];
  // Постер видео — первое фото товара
  const poster = sorted.find((item) => item.mediaType === "PHOTO")?.url ?? null;

  const step = (delta: number) => {
    if (sorted.length === 0) return;
    const next = (activeIndex + delta + sorted.length) % sorted.length;
    setActiveId(sorted[next].id);
  };

  if (!active) {
    return (
      <ImageWithFallback
        src={null}
        alt="Фото товара"
        width={800}
        height={600}
        className="w-full"
      />
    );
  }

  return (
    <div className="grid gap-[10px]">
      <div className="border-cream bg-cream relative overflow-hidden rounded-xl border">
        {active.mediaType === "VIDEO" ? (
          <video
            src={active.url}
            poster={poster ?? undefined}
            controls
            preload="metadata"
            playsInline
            className="aspect-[4/3] w-full bg-black object-contain"
          />
        ) : (
          <ImageWithFallback
            key={active.id}
            src={active.url}
            alt="Фото товара"
            width={800}
            height={600}
            priority
            className="w-full rounded-none"
          />
        )}

        {sorted.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Предыдущее фото или видео"
              className={cn(navButtonClass, "left-[8px]")}
            >
              <ChevronLeft className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Следующее фото или видео"
              className={cn(navButtonClass, "right-[8px]")}
            >
              <ChevronRight className="h-[18px] w-[18px]" />
            </button>
          </>
        ) : null}

        {active.mediaType === "PHOTO" ? (
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label="Открыть фото на весь экран"
            className="text-ink-700 absolute top-[8px] right-[8px] flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow hover:bg-white"
          >
            <Expand className="h-[16px] w-[16px]" />
          </button>
        ) : null}
      </div>

      {sorted.length > 1 ? (
        <div
          role="tablist"
          aria-label="Фото и видео товара"
          className="flex [scrollbar-width:none] gap-[8px] overflow-x-auto pb-[4px] [&::-webkit-scrollbar]:hidden"
        >
          {sorted.map((item, index) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.id === active.id}
              aria-label={
                item.mediaType === "VIDEO"
                  ? "Видео товара"
                  : `Фото ${index + 1}`
              }
              onClick={() => setActiveId(item.id)}
              className={cn(
                "relative h-[64px] w-[80px] shrink-0 overflow-hidden rounded-lg border-2 transition-colors",
                item.id === active.id
                  ? "border-blush-500"
                  : "border-cream-300 hover:border-gold",
              )}
            >
              <ImageWithFallback
                src={item.mediaType === "VIDEO" ? poster : item.url}
                alt=""
                width={80}
                height={64}
                fallbackClassName="h-16 w-20 rounded-none"
                className="h-16 w-20 rounded-none object-cover"
              />
              {item.mediaType === "VIDEO" ? (
                <Play
                  aria-hidden="true"
                  className="absolute inset-0 m-auto h-[18px] w-[18px] text-white drop-shadow"
                />
              ) : null}
            </button>
          ))}
        </div>
      ) : null}

      <Dialog
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        title="Фото товара"
        className="max-w-3xl"
      >
        {active.mediaType === "PHOTO" ? (
          <ImageWithFallback
            src={active.url}
            alt="Фото товара"
            width={1200}
            height={900}
            className="w-full rounded-none"
          />
        ) : null}
      </Dialog>
    </div>
  );
}
