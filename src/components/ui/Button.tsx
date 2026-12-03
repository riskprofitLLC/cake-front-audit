import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";
import { Spinner } from "./Spinner";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-control font-medium " +
    "transition-[background-color,color,box-shadow,transform] duration-200 " +
    "active:translate-y-px disabled:pointer-events-none disabled:opacity-60 " +
    "aria-busy:cursor-wait",
  {
    variants: {
      variant: {
        primary: "bg-espresso text-cream-50 shadow-card hover:bg-ink-900",
        secondary: "bg-gold-100 text-espresso hover:bg-gold-200",
        outline: "border border-line-strong bg-surface text-espresso hover:bg-gold-100",
        ghost: "bg-transparent text-muted hover:bg-cream-200 hover:text-espresso",
        danger: "bg-danger text-white shadow-card hover:bg-danger-hover",
      },
      size: {
        sm: "h-9 px-3.5 text-sm",
        md: "h-11 px-5 text-sm",
        lg: "h-[52px] px-7 text-base",
      },
      fullWidth: { true: "w-full", false: "" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

/** Кнопка дизайн-системы: варианты, размеры и состояние загрузки */
export function Button({
  className,
  variant,
  size,
  fullWidth,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(buttonVariants({ variant, size, fullWidth }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Spinner decorative className="h-4 w-4" /> : null}
      {children}
    </button>
  );
}

export { buttonVariants };
