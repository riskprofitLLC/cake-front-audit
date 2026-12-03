/** Базовый вид полей формы: скругление, граница, фокус и ошибка */
export const fieldBase =
  "w-full rounded-control border border-line bg-surface text-sm text-espresso " +
  "placeholder:text-muted transition-colors " +
  "focus-visible:border-line-strong [&[aria-invalid=true]]:border-danger";

/** Отступ под ведущую иконку поля */
export const fieldWithIcon = "pl-10";
