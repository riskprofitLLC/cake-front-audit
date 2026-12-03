/** Режим API: mock (MSW) или live (настоящий бэкенд) */
export const API_MODE: "mock" | "live" =
  process.env.NEXT_PUBLIC_API_MODE === "live" ? "live" : "mock";

export const IS_MOCK = API_MODE === "mock";

/** Базовый URL бэкенда, включая префикс /api/v1 */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4100/api/v1";