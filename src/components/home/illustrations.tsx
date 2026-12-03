/** Декоративные иллюстрации витрины: рисуны вместо фотографий там, где фото ещё нет */

type IllustrationProps = { className?: string };

/** Торт на столе: коржи, крем, ягоды */
export function CakeIllustration({ className }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <ellipse
        cx="60"
        cy="104"
        rx="38"
        ry="7"
        fill="currentColor"
        opacity="0.12"
      />
      <path
        d="M22 62h76v18a8 8 0 0 1-8 8H30a8 8 0 0 1-8-8V62Z"
        fill="currentColor"
        opacity="0.25"
      />
      <rect
        x="26"
        y="46"
        width="68"
        height="18"
        rx="6"
        fill="currentColor"
        opacity="0.45"
      />
      <rect
        x="30"
        y="30"
        width="60"
        height="18"
        rx="6"
        fill="currentColor"
        opacity="0.65"
      />
      <path
        d="M34 30c0-6 11-10 26-10s26 4 26 10v4H34v-4Z"
        fill="currentColor"
        opacity="0.85"
      />
      <circle cx="46" cy="24" r="4" fill="#b25a68" />
      <circle cx="60" cy="20" r="5" fill="#b25a68" />
      <circle cx="74" cy="24" r="4" fill="#b25a68" />
    </svg>
  );
}

/** Пирожное/десерт на тарелке */
export function DessertIllustration({ className }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <ellipse
        cx="60"
        cy="98"
        rx="34"
        ry="6"
        fill="currentColor"
        opacity="0.12"
      />
      <path d="M28 74h64a32 32 0 0 1-64 0Z" fill="currentColor" opacity="0.3" />
      <rect
        x="24"
        y="66"
        width="72"
        height="8"
        rx="4"
        fill="currentColor"
        opacity="0.55"
      />
      <path
        d="M36 66c0-10 10-16 24-16s24 6 24 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        opacity="0.4"
      />
      <circle cx="60" cy="44" r="7" fill="#b25a68" />
    </svg>
  );
}

/** Подарочный набор: коробка с лентой */
export function GiftSetIllustration({ className }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="26"
        y="52"
        width="68"
        height="46"
        rx="8"
        fill="currentColor"
        opacity="0.3"
      />
      <rect
        x="22"
        y="40"
        width="76"
        height="16"
        rx="6"
        fill="currentColor"
        opacity="0.55"
      />
      <rect x="54" y="40" width="12" height="58" fill="#b25a68" />
      <path
        d="M60 40c-6-14-22-14-22-6 0 6 12 6 22 6Zm0 0c6-14 22-14 22-6 0 6-12 6-22 6Z"
        fill="#b25a68"
      />
    </svg>
  );
}
