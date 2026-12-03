import { cn } from "@/lib/utils/cn";

export interface RadioOption {
  value: string;
  label: string;
  hint?: string;
}

/** Группа радио-кнопок (канал связи, способ получения) */
export function RadioGroup({
  name,
  value,
  options,
  onChange,
  className,
}: {
  name: string;
  value?: string;
  options: RadioOption[];
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <div role="radiogroup" className={cn("grid gap-2", className)}>
      {options.map((option) => {
        const id = `${name}-${option.value}`;
        return (
          <div
            key={option.value}
            className={cn(
              "flex cursor-pointer items-start gap-2.5 rounded-control border p-3",
              "text-sm transition-colors",
              value === option.value
                ? "border-line-strong bg-gold-100"
                : "border-line bg-surface hover:bg-cream-100",
            )}
          >
            <input
              id={id}
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="mt-0.5 h-4 w-4 accent-danger"
            />
            <label htmlFor={id} className="cursor-pointer text-espresso">
              {option.label}
              {option.hint ? (
                <span className="block text-xs text-muted">{option.hint}</span>
              ) : null}
            </label>
          </div>
        );
      })}
    </div>
  );
}
