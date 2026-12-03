import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";
import { FieldError } from "./FieldError";

/** Чекбокс с подписью и необязательной ошибкой */
export function Checkbox({
  className,
  label,
  id,
  error,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: React.ReactNode;
  error?: string | null;
}) {
  const errorId = error && id ? `${id}-error` : undefined;

  return (
    <div>
      <div className="flex items-start gap-2.5">
        <input
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          className={cn(
            "mt-0.5 h-[18px] w-[18px] rounded-sm border-line accent-danger",
            className,
          )}
          {...props}
        />
        <label htmlFor={id} className="text-sm text-espresso">
          {label}
        </label>
      </div>
      <FieldError id={errorId} message={error} />
    </div>
  );
}
