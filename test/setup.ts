import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { useSyncExternalStore } from "react";
import { afterAll, afterEach, beforeAll, beforeEach, vi } from "vitest";
import { server } from "./mswServer";
import { resetNavigation } from "./nextNavigation";
import { useAuthStore } from "../src/store/auth";
import { useCartStore } from "../src/store/cart";
import { useSellerAuthStore } from "../src/store/sellerAuth";

// Роутер App Router в тестах не поднят — отдаём управляемые заглушки
vi.mock("next/navigation", async () => {
  const navigation = await import("./nextNavigation");
  return {
    useRouter: () => ({
      push: navigation.routerPush,
      replace: navigation.routerReplace,
      back: vi.fn(),
      prefetch: vi.fn(),
      refresh: vi.fn(),
    }),
    // Подписка на адрес: смена query перерисовывает компоненты, как в App Router
    useSearchParams: () =>
      useSyncExternalStore(
        navigation.subscribeNavigation,
        navigation.searchParamsSnapshot,
        navigation.searchParamsSnapshot,
      ),
    usePathname: () => "/",
    redirect: vi.fn(),
    notFound: vi.fn(),
  };
});

// Реакт-компоненты требуют флага act-окружения вне браузера
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

configure({ asyncUtilTimeout: 4000 });

// jsdom не реализует эти API, а компоненты их вызывают
const noop = () => {};
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = noop;
}
if (!window.matchMedia) {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: noop,
    removeListener: noop,
    addEventListener: noop,
    removeEventListener: noop,
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
(globalThis as unknown as { ResizeObserver?: unknown }).ResizeObserver ??= NoopObserver;
(globalThis as unknown as { IntersectionObserver?: unknown }).IntersectionObserver ??=
  NoopObserver;

beforeAll(() => server.listen({ onUnhandledRequest: "warn" }));

beforeEach(() => {
  // persist-стор живёт в localStorage — чистим сессию и корзину между тестами
  localStorage.clear();
  useCartStore.setState({ items: [] });
  useAuthStore.setState({ token: null, customer: null });
  useSellerAuthStore.setState({ token: null, user: null });
  resetNavigation();
});

afterEach(() => {
  server.resetHandlers();
  cleanup();
});

afterAll(() => server.close());