import { setupServer } from "msw/node";
import { handlers } from "./handlers";

/** Мок-режим на сервере (SSR и route handlers) */
export const server = setupServer(...handlers);