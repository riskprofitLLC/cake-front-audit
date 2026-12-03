import type { TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";
import { fieldBase } from "./fieldStyles";

/** Многострочное поле ввода */
export function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea className={cn(fieldBase, "py-2.5", className)} {...props} />
  );
}
