"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { getApiErrorMessage } from "@/lib/api/client";
import { cabinetPost } from "@/lib/api/http";
import type { CustomerReview } from "@/lib/api/types";
import { Button } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { Label } from "@/components/ui/Label";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { RatingStarsDisplay, RatingStarsInput } from "./RatingStars";

// Схема зеркалит POST /reviews контракта: оценка 1..5, текст 1..2000
const reviewSchema = z.object({
  rating: z.number().int().min(1, "Поставьте оценку").max(5),
  text: z.string().min(1, "Напишите пару слов о торте").max(2000, "Не больше 2000 символов"),
});

/** Форма отзыва о выполненной заявке: оценка и текст */
export function ReviewForm({
  orderId,
  onSubmitted,
}: {
  orderId: string;
  onSubmitted?: () => void;
}) {
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [errors, setErrors] = useState<{ rating?: string; text?: string }>({});
  const [sent, setSent] = useState<CustomerReview | null>(null);

  const mutation = useMutation({
    mutationFn: async (values: z.infer<typeof reviewSchema>) => {
      const response = await cabinetPost<CustomerReview>("/reviews", {
        orderId,
        rating: values.rating,
        text: values.text,
      });
      return response.data;
    },
    onSuccess: (review) => {
      setSent(review);
      setErrors({});
      // Мок не дописывает отзыв в заявку — просим страницу перечитать данные
      onSubmitted?.();
      toast.show("Спасибо! Отзыв появится после проверки продавцом", "success");
    },
    onError: (error) => {
      toast.show(getApiErrorMessage(error), "error");
    },
  });

  if (sent) {
    return (
      <div className="grid gap-2">
        <div className="flex items-center gap-2">
          <RatingStarsDisplay rating={sent.rating} />
          <span className="text-sm text-muted">Ваш отзыв отправлен на проверку</span>
        </div>
        <p className="text-sm text-espresso">{sent.text}</p>
      </div>
    );
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = reviewSchema.safeParse({ rating, text });
    if (!parsed.success) {
      const fieldErrors: { rating?: string; text?: string } = {};
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === "rating") fieldErrors.rating = issue.message;
        if (issue.path[0] === "text") fieldErrors.text = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    mutation.mutate(parsed.data);
  }

  return (
    <form className="grid gap-4" noValidate onSubmit={onSubmit}>
      <div>
        <Label required>Оценка</Label>
        <RatingStarsInput value={rating} onChange={setRating} />
        <FieldError message={errors.rating} />
      </div>
      <div>
        <Label htmlFor="review-text" required>
          Впечатления о торте
        </Label>
        <Textarea
          id="review-text"
          rows={4}
          maxLength={2000}
          placeholder="Понравился вкус, оформление, своё мнение о доставке…"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <div className="mt-1 flex items-center justify-between">
          <FieldError message={errors.text} />
          <span className="text-xs text-muted">{text.length}/2000</span>
        </div>
      </div>
      <div>
        <Button type="submit" loading={mutation.isPending}>
          Отправить отзыв
        </Button>
      </div>
    </form>
  );
}