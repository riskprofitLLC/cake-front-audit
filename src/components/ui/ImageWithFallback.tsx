"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils/cn";

/** Фото товара с заглушкой, если изображение не загрузилось */
export function ImageWithFallback({
  src,
  alt,
  width = 800,
  height = 600,
  sizes,
  className,
  fallbackClassName,
  priority,
}: {
  src: string | null;
  alt: string;
  width?: number;
  height?: number;
  sizes?: string;
  className?: string;
  fallbackClassName?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          "flex items-center justify-center bg-cream-200 text-sm text-muted",
          fallbackClassName ?? "h-48 w-full rounded-card",
        )}
      >
        Фото скоро появится
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      priority={priority}
      onError={() => setFailed(true)}
      className={cn("rounded-card object-cover", className)}
    />
  );
}
