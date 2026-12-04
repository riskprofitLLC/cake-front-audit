"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { adminApi } from "@/lib/api/adminClient";
import { useSellerAuth } from "@/store/sellerAuth";
import { Button } from "@/components/ui/Button";
import { Card, CardDescription } from "@/components/ui/Card";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";

// Логин продавца один на кондитерскую — берём из сида backend
const SELLER_LOGIN = "seller";

const loginSchema = z.object({
  password: z.string().min(1, "Введите пароль"),
});

type LoginForm = z.infer<typeof loginSchema>;

/** Вход продавца по паролю (F7) */
export function LoginForm() {
  const router = useRouter();
  const { setSession, isAuthenticated } = useSellerAuth();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { password: "" },
  });

  // Уже вошёл — сразу в кабинет
  useEffect(() => {
    if (isAuthenticated) router.replace("/admin");
  }, [isAuthenticated, router]);

  async function submit(values: LoginForm) {
    setFormError(null);
    try {
      // Контракт входа не меняем — логин подставляем константой
      const { data } = await adminApi.post("/auth/login", {
        login: SELLER_LOGIN,
        ...values,
      });
      setSession(data.accessToken, data.user);
      router.replace("/admin");
    } catch (error) {
      const status = (error as { response?: { status?: number } })?.response
        ?.status;
      // Контракт отвечает 401 Invalid credentials на неверную пару
      setFormError(
        status === 401
          ? "Неверный пароль"
          : "Не удалось войти. Попробуйте ещё раз.",
      );
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-12">
      <Card>
        {/* Страница входа показывается без оболочки кабинета — h1 здесь свой */}
        <h1 className="font-serif text-h3 font-semibold text-espresso">
          Кабинет продавца
        </h1>
        <CardDescription>
          Вход по паролю — только для владельца кондитерской.
        </CardDescription>
        <form
          className="mt-6 grid gap-4"
          noValidate
          onSubmit={handleSubmit(submit)}
        >
          <div>
            <Label htmlFor="password" required>
              Пароль
            </Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              {...register("password")}
            />
            <FieldError message={errors.password?.message} />
          </div>
          <Button type="submit" loading={isSubmitting} fullWidth>
            Войти
          </Button>
        </form>
        {formError ? (
          <p role="alert" className="mt-4 text-sm text-danger">
            {formError}
          </p>
        ) : null}
      </Card>
    </div>
  );
}
