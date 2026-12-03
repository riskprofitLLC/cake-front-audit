import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { fieldBase, fieldWithIcon } from "./fieldStyles";

/** Текстовое поле ввода с необязательной ведущей иконкой */
export function Input({
  className,
  icon,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { icon?: ReactNode }) {
  return (
    <div className="relative">
      {icon ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
        >
          {icon}
        </span>
      ) : null}
      <input
        className={cn(fieldBase, "py-2.5", icon && fieldWithIcon, className)}
        {...props}
      />
    </div>
  );
}
