/** Пункты навигации витрины — общие для шапки и мобильного меню */
export const navLinks = [
  { href: "/cakes", label: "Торты" },
  { href: "/#how-to-order", label: "Как заказать" },
  { href: "/#reviews", label: "Отзывы" },
  { href: "/#faq", label: "Вопросы" },
];

/** Активный пункт: точный адрес или якорь на текущей главной странице */
export function isNavLinkActive(
  href: string,
  pathname: string | null,
): boolean {
  if (!pathname) return false;
  if (href.startsWith("/#")) return pathname === "/";
  return pathname === href;
}
