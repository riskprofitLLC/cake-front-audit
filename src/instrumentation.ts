import { IS_MOCK } from "@/lib/api/env";

/** Старт моков на сервере: SSR и route handlers видят те же handlers */
export async function register() {
  if (IS_MOCK && process.env.NEXT_RUNTIME === "nodejs") {
    const { server } = await import("@/lib/mock/server");
    server.listen({ onUnhandledRequest: "bypass" });
  }
}