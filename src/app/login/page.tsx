"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Suspense, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter, useSearchParams } from "next/navigation";
import { z } from "zod";
import { api, getApiErrorMessage } from "@/lib/api/client";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { Button } from "@/components/ui/Button";
import { Card, CardDescription, CardTitle } from "@/components/ui/Card";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";

const emailSchema = z.object({
  email: z.string().min(1, "Укажите email").email("Некорректный email"),
});

const codeSchema = z.object({
  code: z
    .string()
    .min(1, "Введите код из письма")
    .regex(/^\d{6}$/, "Код состоит из 6 цифр"),
});

type EmailForm = z.infer<typeof emailSchema>;
type CodeForm = z.infer<typeof codeSchema>;

/** Вход покупателя по коду на email (F14) */
function CustomerLogin() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, setSession } = useCustomerAuth();

  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  const emailForm = useForm<EmailForm>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  });
  const codeForm = useForm<CodeForm>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: "" },
  });

  // Уже вошёл — уводим в кабинет или на запрошенную страницу
  useEffect(() => {
    if (!isAuthenticated) return;
    const next = searchParams.get("next");
    router.replace(next && next.startsWith("/") ? next : "/cabinet");
  }, [isAuthenticated, router, searchParams]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function requestCode(value: string) {
    setFormError(null);
    try {
      await api.post("/auth/customer/request-code", { email: value });
      setEmail(value);
      setStep("code");
      setNotice(`Код отправлен на ${value}. Проверьте почту и спам.`);
      setCooldown(30);
      codeForm.reset({ code: "" });
    } catch (error) {
      setFormError(getApiErrorMessage(error));
    }
  }

  async function verifyCode(value: CodeForm) {
    setFormError(null);
    try {
      const { data } = await api.post("/auth/customer/verify-code", {
        email,
        code: value.code,
      });
      setSession(data.accessToken, data.customer);
      const next = searchParams.get("next");
      router.replace(next && next.startsWith("/") ? next : "/cabinet");
    } catch (error) {
      setFormError(getApiErrorMessage(error));
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-12">
      <Card>
        <CardTitle>Личный кабинет</CardTitle>
        <CardDescription>
          Вход по коду на email — пароль не нужен. Новый email создаст аккаунт
          автоматически.
        </CardDescription>

        {notice ? (
          <p className="mt-4 rounded-xl bg-gold-200/40 px-3.5 py-2.5 text-sm text-ink-700">
            {notice}
          </p>
        ) : null}

        {step === "email" ? (
          <form
            className="mt-6 grid gap-4"
            noValidate
            onSubmit={emailForm.handleSubmit((values) => requestCode(values.email))}
          >
            <div>
              <Label htmlFor="email" required>
                Email
              </Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="anna@example.com"
                {...emailForm.register("email")}
              />
              <FieldError message={emailForm.formState.errors.email?.message} />
            </div>
            <Button type="submit" loading={emailForm.formState.isSubmitting} fullWidth>
              Получить код
            </Button>
          </form>
        ) : (
          <form
            className="mt-6 grid gap-4"
            noValidate
            onSubmit={codeForm.handleSubmit(verifyCode)}
          >
            <div>
              <Label htmlFor="code" required>
                Код из письма
              </Label>
              <Input
                id="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="000000"
                {...codeForm.register("code")}
              />
              <FieldError message={codeForm.formState.errors.code?.message} />
            </div>

            <Button type="submit" loading={codeForm.formState.isSubmitting} fullWidth>
              Войти
            </Button>

            <div className="flex items-center justify-between text-sm">
              <button
                type="button"
                className="text-ink-500 underline hover:text-blush-700"
                onClick={() => {
                  setStep("email");
                  setNotice(null);
                }}
              >
                Изменить email
              </button>
              <button
                type="button"
                disabled={cooldown > 0}
                className="text-ink-500 underline hover:text-blush-700 disabled:no-underline disabled:opacity-60"
                onClick={() => requestCode(email)}
              >
                {cooldown > 0 ? `Отправить снова (${cooldown})` : "Отправить снова"}
              </button>
            </div>
          </form>
        )}

        {formError ? (
          <p role="alert" className="mt-4 text-sm text-red-600">
            {formError}
          </p>
        ) : null}
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-4 py-12">Загрузка…</div>}>
      <CustomerLogin />
    </Suspense>
  );
}
