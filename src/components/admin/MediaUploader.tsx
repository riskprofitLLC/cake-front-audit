"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { useUploadFile } from "./queries";
import type { MediaType } from "@/lib/api/types";

/** Медиа товара в редакторе: загрузка, превью, порядок и удаление (F9) */

export interface DraftMedia {
  url: string;
  mediaType: MediaType;
}

// Лимиты контракта на загрузку в хранилище
const PHOTO_MAX_MB = 20;
const VIDEO_MAX_MB = 300;

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic"];
const VIDEO_TYPES = ["video/mp4", "video/quicktime"];

function limitFor(type: string): number | null {
  if (PHOTO_TYPES.includes(type)) return PHOTO_MAX_MB * 1024 * 1024;
  if (VIDEO_TYPES.includes(type)) return VIDEO_MAX_MB * 1024 * 1024;
  return null;
}

export function MediaUploader({
  value,
  onChange,
}: {
  value: DraftMedia[];
  onChange: (media: DraftMedia[]) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const upload = useUploadFile();
  const toast = useToast();

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onChange(next);
  }
  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const added: DraftMedia[] = [];
    for (const file of Array.from(files)) {
      const limit = limitFor(file.type);
      if (limit === null) {
        setError(`Файл «${file.name}»: неподдерживаемый формат`);
        continue;
      }
      if (file.size > limit) {
        setError(
          `Файл «${file.name}» больше лимита (${PHOTO_TYPES.includes(file.type) ? PHOTO_MAX_MB : VIDEO_MAX_MB} МБ)`,
        );
        continue;
      }
      try {
        const uploaded = await upload.mutateAsync(file);
        added.push({ url: uploaded.url, mediaType: uploaded.mediaType });
      } catch {
        setError(`Не удалось загрузить «${file.name}»`);
      }
    }
    if (added.length > 0) {
      onChange([...value, ...added]);
      toast.show("Медиа загружено", "success");
    }
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={fileRef}
          type="file"
          accept={[...PHOTO_TYPES, ...VIDEO_TYPES].join(",")}
          multiple
          className="hidden"
          onChange={(event) => {
            void onFiles(event.target.files);
            event.target.value = "";
          }}
        />
        <Button
          variant="secondary"
          size="sm"
          type="button"
          loading={upload.isPending}
          onClick={() => fileRef.current?.click()}
        >
          Загрузить фото или видео
        </Button>
        <p className="text-muted text-xs">
          Фото до {PHOTO_MAX_MB} МБ, видео до {VIDEO_MAX_MB} МБ. Первое медиа —
          главное фото каталога.
        </p>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}

      {value.length === 0 ? (
        <p className="border-line text-muted rounded-control border border-dashed px-4 py-6 text-center text-sm">
          Медиа пока не добавлено
        </p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {value.map((item, index) => (
            <li
              key={`${item.url}-${index}`}
              className="border-line-subtle rounded-control border p-2"
            >
              {item.mediaType === "VIDEO" ? (
                <video
                  src={item.url}
                  controls
                  className="bg-cream-100 h-28 w-full rounded-lg object-cover"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.url}
                  alt=""
                  className="bg-cream-100 h-28 w-full rounded-lg object-cover"
                />
              )}
              <div className="mt-2 flex items-center justify-between">
                <span className="text-muted text-xs">
                  {index === 0 ? "Главное" : `№${index + 1}`}
                </span>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    aria-label="Выше"
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                  >
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    aria-label="Ниже"
                    disabled={index === value.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    aria-label="Удалить"
                    onClick={() =>
                      onChange(value.filter((_, i) => i !== index))
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
