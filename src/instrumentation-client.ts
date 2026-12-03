import { IS_MOCK } from "@/lib/api/env";

// Мок-worker стартует до кода приложения, чтобы первый запрос уже перехватывался
if (IS_MOCK && typeof window !== "undefined") {
  void import("@/lib/mock/browser");
}