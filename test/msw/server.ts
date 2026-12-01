import { setupServer } from "msw/node";
import { handlers } from "./handlers.ts";

/** MSW server for Vitest; started and reset in test/setup.ts. */
export const server = setupServer(...handlers);
