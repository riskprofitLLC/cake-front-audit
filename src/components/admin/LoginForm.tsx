"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { adminApi } from "@/lib/api/adminClient";
import { useSellerAuth } from "@/store/sellerAuth";
import { Button } from "@/components/ui/Button";
import { Card, CardDescription, CardTitle } from "@/components/ui/Card";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";

const loginSchema = z.object({
  login: z.string().min(1, "Укажите логин"),
  password: z.string().min(1, "Введите пароль"),
});

type LoginForm = z.infer<typeof loginSchema>;

/** Вход продавца по логину и паролю (F7) */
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
    defaultValues: { login: "", password: "" },
  });

  // Уже вошёл — сразу в кабинет
  useEffect(() => {
    if (isAuthenticated) router.replace("/admin");
  }, [isAuthenticated, router]);

  async function submit(values: LoginForm) {
    setFormError(null);
    try {
      const { data } = await adminApi.post("/auth/login", values);
      setSession(data.accessToken, data.user);
      router.replace("/admin");
    } catch (error) {
      const status = (error as { response?: { status?: number } })?.response
        ?.status;
      // Контракт отвечает 401 Invalid credentials на неверную пару
      setFormError(
        status === 401
          ? "Неверный логин или пароль"
          : "Не удалось войти. Попробуйте ещё раз.",
      );
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-12">
      <Card>
        <CardTitle>Кабинет продавца</CardTitle>
        <CardDescription>
          Вход по логину и паролю — только для владельца кондитерской.
        </CardDescription>
        <form
          className="mt-6 grid gap-4"
          noValidate
          onSubmit={handleSubmit(submit)}
        >
          <div>
            <Label htmlFor="login" required>
              Логин
            </Label>
            <Input id="login" autoComplete="username" {...register("login")} />
            <FieldError message={errors.login?.message} />
          </div>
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
