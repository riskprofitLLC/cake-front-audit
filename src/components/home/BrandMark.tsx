/** Знак кондитерской: слоёный торт с вишней, цвет наследуется от текста */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M6 20c0-4.4 4.5-8 10-8s10 3.6 10 8v2H6v-2Z"
        fill="currentColor"
        opacity="0.35"
      />
      <path
        d="M7 22h18c0 1.7-1.3 3-3 3H10c-1.7 0-3-1.3-3-3Z"
        fill="currentColor"
      />
      <rect
        x="5"
        y="26"
        width="22"
        height="2.5"
        rx="1.25"
        fill="currentColor"
      />
      <circle cx="16" cy="9" r="2.5" fill="currentColor" />
      <path
        d="M16 6.5c0-1.6 1.2-2.4 2.2-2.9-.4 1.5-.6 2.4-.3 2.9h-.9Z"
        fill="currentColor"
      />
    </svg>
  );
}
