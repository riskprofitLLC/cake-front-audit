"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { getApiErrorMessage } from "@/lib/api/client";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { RadioGroup } from "@/components/ui/RadioGroup";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { MediaUploader, type DraftMedia } from "./MediaUploader";
import { saveProductFields } from "./productFields";
import {
  useAdminCategories,
  useCreateProduct,
  usePublicSettings,
  useUpdateProduct,
} from "./queries";

/** Редактор товара кабинета: поля, цена от 500 ₽/кг, медиа, черновик (F9) */

const decimalField = (message: string) =>
  z
    .string()
    .refine((value) => value === "" || /^\d+(\.\d+)?$/.test(value), message);

const productSchema = z
  .object({
    title: z.string().min(2, "Название от 2 символов"),
    description: z.string().min(1, "Короткое описание обязательно"),
    categoryId: z.string().min(1, "Выберите категорию"),
    bakingDays: z
      .string()
      .regex(/^\d+$/, "Срок в днях — целое число")
      .refine((value) => Number(value) >= 1, "Срок от 1 дня"),
    pricePerKg: z
      .string()
      .regex(/^\d+(\.\d+)?$/, "Цена — число")
      .refine(
        (value) => Number(value) >= 500,
        "Цена за кг не может быть ниже 500 ₽",
      ),
    minWeightKg: decimalField("Масса — число в кг"),
    maxWeightKg: decimalField("Масса — число в кг"),
    prepaymentPercent: z.union([
      z.literal(""),
      z
        .string()
        .regex(/^\d+$/, "Процент — целое число")
        .refine(
          (value) => Number(value) >= 10 && Number(value) <= 100,
          "Предоплата от 10% до 100%",
        ),
    ]),
    sortOrder: z.union([
      z.literal(""),
      z.string().regex(/^\d+$/, "Порядок — целое число"),
    ]),
  })
  // Если заданы обе границы массы, нижняя не может быть выше верхней
  .refine(
    (values) =>
      values.minWeightKg === "" ||
      values.maxWeightKg === "" ||
      Number(values.minWeightKg) <= Number(values.maxWeightKg),
    { message: "Минимальная масса больше максимальной", path: ["maxWeightKg"] },
  );

type ProductFormValues = z.infer<typeof productSchema>;
export interface ProductInitialValues {
  title: string;
  description: string;
  categoryId: string;
  bakingDays: string;
  pricePerKg: string;
  minWeightKg: string;
  maxWeightKg: string;
  prepaymentPercent: string;
  /** true, если текущий процент товара загружен и его можно сбросить в общий */
  prepaymentLoaded?: boolean;
  sortOrder: string;
}

export function ProductForm({
  mode,
  productId,
  initial,
  initialMedia,
}: {
  mode: "create" | "edit";
  productId?: string;
  initial: ProductInitialValues;
  initialMedia: DraftMedia[];
}) {
  const router = useRouter();
  const toast = useToast();
  const categories = useAdminCategories();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const publicSettings = usePublicSettings();

  const [media, setMedia] = useState<DraftMedia[]>(initialMedia);
  const [formError, setFormError] = useState<string | null>(null);
  // Режим предоплаты: общий процент из настроек или свой для этого торта
  const [prepayMode, setPrepayMode] = useState<"common" | "custom">(
    initial.prepaymentPercent === "" ? "common" : "custom",
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: initial,
  });

  // Несохранённые изменения — предупреждаем при уходе со страницы
  const dirty =
    isDirty ||
    media.length !== initialMedia.length ||
    media.some((item, index) => item.url !== initialMedia[index]?.url);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  async function save(values: ProductFormValues, isPublished: boolean) {
    setFormError(null);

    // Свой процент шлём числом; «общий из настроек» — явным null, но только
    // когда текущее значение известно, иначе ключ не отправляем вовсе
    let prepaymentPercent: number | null | undefined;
    if (prepayMode === "custom") {
      const raw = values.prepaymentPercent.trim();
      if (raw === "") {
        setFormError("Укажите процент предоплаты или выберите общий из настроек");
        return;
      }
      prepaymentPercent = Number(raw);
    } else if (initial.prepaymentLoaded) {
      prepaymentPercent = null;
    }

    const payload = {
      title: values.title.trim(),
      description: values.description.trim(),
      categoryId: values.categoryId,
      bakingDays: Number(values.bakingDays),
      pricePerKg: String(Number(values.pricePerKg)),
      minWeightKg:
        values.minWeightKg === "" ? null : String(Number(values.minWeightKg)),
      maxWeightKg:
        values.maxWeightKg === "" ? null : String(Number(values.maxWeightKg)),
      prepaymentPercent,
      sortOrder: values.sortOrder === "" ? undefined : Number(values.sortOrder),
      isPublished,
      media,
    };
    try {
      // Ответ несёт id товара: запоминаем поля, которых нет в списке кабинета
      const result =
        mode === "create"
          ? await createProduct.mutateAsync(payload)
          : await updateProduct.mutateAsync({ id: productId ?? "", payload });
      saveProductFields(result.id, {
        description: payload.description,
        media,
        prepaymentPercent:
          prepaymentPercent === undefined ? null : prepaymentPercent,
        sortOrder:
          payload.sortOrder === undefined ? undefined : payload.sortOrder,
      });
      toast.show(
        mode === "create"
          ? isPublished
            ? "Торт опубликован"
            : "Черновик сохранён"
          : "Изменения сохранены",
        "success",
      );
      router.push("/admin/products");
    } catch (error) {
      setFormError(getApiErrorMessage(error));
    }
  }

  const pending =
    isSubmitting || createProduct.isPending || updateProduct.isPending;

  return (
    <form
      className="grid gap-5"
      noValidate
      onSubmit={(event) => event.preventDefault()}
    >
      <Card className="grid gap-4">
        <CardTitle>Основное</CardTitle>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="title" required>
              Название
            </Label>
            <Input id="title" {...register("title")} />
            <FieldError message={errors.title?.message} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="description" required>
              Описание
            </Label>
            <Textarea id="description" rows={4} {...register("description")} />
            <FieldError message={errors.description?.message} />
          </div>
          <div>
            <Label htmlFor="categoryId" required>
              Категория
            </Label>
            <Select
              id="categoryId"
              options={(categories.data ?? []).map((category) => ({
                value: category.id,
                label: category.title,
              }))}
              {...register("categoryId")}
            />
            <FieldError message={errors.categoryId?.message} />
          </div>
          <div>
            <Label htmlFor="bakingDays" required>
              Срок изготовления, дней
            </Label>
            <Input
              id="bakingDays"
              inputMode="numeric"
              {...register("bakingDays")}
            />
            <FieldError message={errors.bakingDays?.message} />
          </div>
        </div>
      </Card>

      <Card className="grid gap-4">
        <CardTitle>Цена и масса</CardTitle>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Label htmlFor="pricePerKg" required>
              Цена за кг, ₽
            </Label>
            <Input
              id="pricePerKg"
              inputMode="decimal"
              {...register("pricePerKg")}
            />
            <FieldError message={errors.pricePerKg?.message} />
          </div>
          <div>
            <Label htmlFor="minWeightKg">Минимальная масса, кг</Label>
            <Input
              id="minWeightKg"
              inputMode="decimal"
              placeholder="не ограничена"
              {...register("minWeightKg")}
            />
            <FieldError message={errors.minWeightKg?.message} />
          </div>
          <div>
            <Label htmlFor="maxWeightKg">Максимальная масса, кг</Label>
            <Input
              id="maxWeightKg"
              inputMode="decimal"
              placeholder="не ограничена"
              {...register("maxWeightKg")}
            />
            <FieldError message={errors.maxWeightKg?.message} />
          </div>
          <div className="sm:col-span-2">
            <span className="mb-1.5 block text-sm font-medium text-espresso">
              Предоплата, %
            </span>
            <RadioGroup
              name="prepayMode"
              value={prepayMode}
              options={[
                {
                  value: "common",
                  label: "Общий процент из настроек",
                  hint: publicSettings.data
                    ? `${publicSettings.data.prepaymentDefaultPercent}%`
                    : undefined,
                },
                { value: "custom", label: "Свой процент для этого торта" },
              ]}
              onChange={(value: string) =>
                setPrepayMode(value === "custom" ? "custom" : "common")
              }
            />
            {prepayMode === "custom" ? (
              <div className="mt-2 max-w-[220px]">
                <Label htmlFor="prepaymentPercent">Свой процент, %</Label>
                <Input
                  id="prepaymentPercent"
                  inputMode="numeric"
                  placeholder="например 70"
                  {...register("prepaymentPercent")}
                />
                <FieldError message={errors.prepaymentPercent?.message} />
              </div>
            ) : null}
          </div>
        </div>
      </Card>

      <Card className="grid gap-4">
        <MediaUploader value={media} onChange={setMedia} />
      </Card>

      <Card className="grid gap-4">
        <CardTitle>Порядок и публикация</CardTitle>
        <div className="grid gap-4 sm:max-w-xs">
          <div>
            <Label htmlFor="sortOrder">Порядок в каталоге</Label>
            <Input
              id="sortOrder"
              inputMode="numeric"
              placeholder="по умолчанию"
              {...register("sortOrder")}
            />
            <FieldError message={errors.sortOrder?.message} />
          </div>
        </div>
      </Card>

      {formError ? (
        <p role="alert" className="text-sm text-danger">
          {formError}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          loading={pending}
          onClick={handleSubmit((values) => void save(values, true))}
        >
          Опубликовать на витрине
        </Button>
        {/* Черновик сохраняется без публикации */}
        <Button
          variant="secondary"
          type="button"
          loading={pending}
          onClick={handleSubmit((values) => void save(values, false))}
        >
          Сохранить черновик
        </Button>
        <Button
          variant="ghost"
          type="button"
          onClick={() => router.push("/admin/products")}
        >
          Отмена
        </Button>
      </div>
    </form>
  );
}
