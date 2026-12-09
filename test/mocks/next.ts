/**
 * Shared mocks for Next.js request/cache/navigation APIs. test/setup.ts installs them
 * for every test file with vi.mock, so tests only use the helpers below to arrange
 * request state and to assert on the spies.
 */
import { vi } from "vitest";

/** Thrown by the mocked `redirect()`, like Next's NEXT_REDIRECT error. */
export class RedirectError extends Error {
  readonly url: string;

  constructor(url: string) {
    super(`NEXT_REDIRECT ${url}`);
    this.name = "RedirectError";
    this.url = url;
  }
}

export class NotFoundError extends Error {
  constructor() {
    super("NEXT_NOT_FOUND");
    this.name = "NotFoundError";
  }
}

type CookieOptions = Record<string, unknown> & { maxAge?: number };
type StoredCookie = { name: string; value: string; options?: CookieOptions };

const request = {
  headers: new Headers(),
  cookies: new Map<string, StoredCookie>(),
  cookiesWritable: true,
  searchParams: new URLSearchParams(),
};

/* ------------------------------- next/headers ------------------------------ */

export const cookieStore = {
  getAll: () => [...request.cookies.values()].map(({ name, value }) => ({ name, value })),
  get: (name: string) => request.cookies.get(name),
  has: (name: string) => request.cookies.has(name),
  set: vi.fn((name: string, value: string, options?: CookieOptions) => {
    if (!request.cookiesWritable) {
      throw new Error("Cookies can only be modified in a Server Action or Route Handler.");
    }
    if (options?.maxAge === 0 || value === "") request.cookies.delete(name);
    else request.cookies.set(name, { name, value, options });
  }),
  delete: vi.fn((name: string) => request.cookies.delete(name)),
};

export const nextHeaders = {
  headers: vi.fn(async () => request.headers),
  cookies: vi.fn(async () => cookieStore),
};

/* -------------------------------- next/cache ------------------------------- */

export const nextCache = {
  updateTag: vi.fn(),
  revalidateTag: vi.fn(),
  revalidatePath: vi.fn(),
  refresh: vi.fn(),
  cacheTag: vi.fn(),
  cacheLife: vi.fn(),
};

/* -------------------------------- next/server ------------------------------ */

type AfterTask = Promise<unknown> | (() => unknown);
const afterTasks: AfterTask[] = [];

/** `after()` only queues work, like Next does until the response is sent. */
export const nextServer = {
  after: vi.fn((task: AfterTask) => {
    afterTasks.push(task);
  }),
};

/** Runs everything queued with `after()`, as Next does once the response has been sent. */
export async function runAfterTasks() {
  while (afterTasks.length > 0) {
    const task = afterTasks.shift() as AfterTask;
    await (typeof task === "function" ? task() : task);
  }
}

/* ----------------------------- next/navigation ----------------------------- */

const router = {
  push: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  prefetch: vi.fn(),
};

export const nextNavigation = {
  redirect: vi.fn((url: string): never => {
    throw new RedirectError(url);
  }),
  permanentRedirect: vi.fn((url: string): never => {
    throw new RedirectError(url);
  }),
  notFound: vi.fn((): never => {
    throw new NotFoundError();
  }),
  useSearchParams: vi.fn(() => request.searchParams),
  usePathname: vi.fn(() => "/"),
  useRouter: vi.fn(() => router),
};

/* --------------------------------- helpers --------------------------------- */

export function setRequestHeaders(headers: Record<string, string>) {
  request.headers = new Headers(headers);
}

export function setCookie(name: string, value: string) {
  request.cookies.set(name, { name, value });
}

export function getCookie(name: string) {
  return request.cookies.get(name)?.value;
}

/** Simulates a Server Component render, where Next forbids writing cookies. */
export function setCookiesWritable(writable: boolean) {
  request.cookiesWritable = writable;
}

/** Controls what `useSearchParams()` returns, e.g. `setSearchParams("type=web-app")`. */
export function setSearchParams(query: string) {
  request.searchParams = new URLSearchParams(query);
}

export function resetNextMocks() {
  request.headers = new Headers();
  request.cookies = new Map();
  request.cookiesWritable = true;
  request.searchParams = new URLSearchParams();
  afterTasks.length = 0;
}
