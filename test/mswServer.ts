import { setupServer } from "msw/node";
import { handlers } from "../src/lib/mock/handlers";

/** MSW-сервер на фикстурах мок-режима: та же сеть, что и в браузере */
export const server = setupServer(...handlers);