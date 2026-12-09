import "@testing-library/jest-dom/vitest";
import { afterAll, afterEach, beforeAll, vi } from "vitest";
import { resetNextMocks } from "./mocks/next";
import { resetDb } from "./msw/db";
import { server } from "./msw/server";

// Next.js request/cache/navigation APIs, shared by every test file (see test/mocks/next.ts).
vi.mock("next/headers", async () => (await import("./mocks/next")).nextHeaders);
vi.mock("next/cache", async () => (await import("./mocks/next")).nextCache);
vi.mock("next/navigation", async () => (await import("./mocks/next")).nextNavigation);
// Only `after()` is replaced; NextResponse and friends stay real for src/proxy.ts.
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  ...(await import("./mocks/next")).nextServer,
}));

const isBrowserEnvironment = typeof window !== "undefined";

if (isBrowserEnvironment) {
  const { installBrowserStubs } = await import("./mocks/browser");
  installBrowserStubs();
}

// Any request the fake Supabase doesn't handle fails the test (MSW 3 calls these "frames").
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));

afterEach(async () => {
  if (isBrowserEnvironment) {
    const { cleanup } = await import("@testing-library/react");
    cleanup();
  }
  server.resetHandlers();
  resetDb();
  resetNextMocks();
});

afterAll(() => server.close());
