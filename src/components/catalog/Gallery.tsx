"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, Play } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { cn } from "@/lib/utils/cn";
import type { ProductMedia } from "@/lib/api/types";

// Кнопка навигации поверх превью
const navButtonClass =
  "absolute top-1/2 flex h-9 w-9 -translate-y-1/2 items-center " +
  "justify-center rounded-full bg-surface/90 text-espresso shadow-card " +
  "transition-transform hover:bg-surface active:scale-95";

/** Минimuмальный горизонтальный свайп, который листает превью */
const SWIPE_THRESHOLD_PX = 40;

/** Галерея товара: превью со свайпом, миниатюры, стрелки и полноэкранный просмотр */
export function Gallery({ media }: { media: ProductMedia[] }) {
  const sorted = [...media].sort((a, b) => a.sortOrder - b.sortOrder);
  const [activeId, setActiveId] = useState(sorted[0]?.id);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  // Видео запускаем по клику: до этого на месте плеера постер и иконка play
  const [videoPlaying, setVideoPlaying] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const activeIndex = sorted.findIndex((item) => item.id === activeId);
  const active = sorted[activeIndex === -1 ? 0 : activeIndex];
  // Постер видео — первое фото товара
  const poster = sorted.find((item) => item.mediaType === "PHOTO")?.url ?? null;

  const step = (delta: number) => {
    if (sorted.length === 0) return;
    setVideoPlaying(false);
    const next = (activeIndex + delta + sorted.length) % sorted.length;
    setActiveId(sorted[next].id);
  };

  // Свайп влево-вправо листает превью так же, как стрелки
  const onTouchStart = (event: React.TouchEvent) => {
    touchStartX.current = event.touches[0].clientX;
  };

  const onTouchEnd = (event: React.TouchEvent) => {
    const start = touchStartX.current;
    touchStartX.current = null;
    if (start === null || sorted.length < 2) return;
    const delta = event.changedTouches[0].clientX - start;
    if (Math.abs(delta) < SWIPE_THRESHOLD_PX) return;
    step(delta < 0 ? 1 : -1);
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
    <div className="grid gap-snug">
      <div
        className="border-line-subtle relative overflow-hidden rounded-card border bg-surface-sunken"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {active.mediaType === "VIDEO" ? (
          <div className="relative">
            <video
              src={active.url}
              poster={poster ?? undefined}
              controls={videoPlaying}
              preload="metadata"
              playsInline
              className="aspect-[4/3] w-full bg-espresso object-contain"
            />
            {/* Пока видео не запущено, поверх постера лежит понятная кнопка play */}
            {!videoPlaying ? (
              <button
                type="button"
                onClick={() => setVideoPlaying(true)}
                aria-label="Воспроизвести видео товара"
                className="absolute inset-0 flex items-center justify-center"
              >
                <span className="bg-surface/95 text-blush-deep flex h-16 w-16 items-center justify-center rounded-full shadow-raised transition-transform hover:scale-105 active:scale-95 motion-reduce:transition-none">
                  <Play className="ml-tightest h-icon w-icon" aria-hidden="true" />
                </span>
              </button>
            ) : null}
          </div>
        ) : (
          <ImageWithFallback
            key={active.id}
            src={active.url}
            alt="Фото товара"
            width={800}
            height={600}
            sizes="(min-width: 1024px) 50vw, 100vw"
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
              className={cn(navButtonClass, "left-snug")}
            >
              <ChevronLeft className="h-icon w-icon" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Следующее фото или видео"
              className={cn(navButtonClass, "right-snug")}
            >
              <ChevronRight className="h-icon w-icon" />
            </button>
          </>
        ) : null}

        {active.mediaType === "PHOTO" ? (
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label="Открыть фото на весь экран"
            className="text-espresso absolute right-snug top-snug flex h-9 w-9 items-center justify-center rounded-full bg-surface/90 shadow-card hover:bg-surface"
          >
            <Expand className="h-icon w-icon" />
          </button>
        ) : null}
      </div>

      {sorted.length > 1 ? (
        <div
          role="tablist"
          aria-label="Фото и видео товара"
          className="flex [scrollbar-width:none] gap-snug overflow-x-auto pb-tightest [&::-webkit-scrollbar]:hidden"
        >
          {sorted.map((item, index) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.id === active.id}
              aria-label={
                item.mediaType === "VIDEO" ? "Видео товара" : `Фото ${index + 1}`
              }
              onClick={() => {
                setVideoPlaying(false);
                setActiveId(item.id);
              }}
              className={cn(
                "relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border-line transition-colors",
                item.id === active.id
                  ? "border-blush-deep border-2"
                  : "hover:border-line-strong border",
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
                  className="absolute inset-0 m-auto h-icon w-icon text-cream-light drop-shadow"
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
          <div className="grid gap-snug">
            <ImageWithFallback
              src={active.url}
              alt="Фото товара"
              width={1200}
              height={900}
              sizes="(min-width: 768px) 60vw, 90vw"
              className="w-full rounded-none"
            />            {/* Внутри лайтбокса листаем то же медиа, что и в превью */}
            {sorted.filter((item) => item.mediaType === "PHOTO").length > 1 ? (
              <div className="flex items-center justify-between gap-snug">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Предыдущее фото или видео"
                  className="border-line-subtle text-espresso rounded-control flex items-center gap-tightest border px-snug py-tightest text-sm hover:bg-surface-sunken"
                >
                  <ChevronLeft className="h-icon w-icon" aria-hidden="true" />
                  Назад
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Следующее фото или видео"
                  className="border-line-subtle text-espresso rounded-control flex items-center gap-tightest border px-snug py-tightest text-sm hover:bg-surface-sunken"
                >
                  Вперёд
                  <ChevronRight className="h-icon w-icon" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
