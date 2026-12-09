/**
 * Standalone fake Supabase for the mocked Playwright run: `pnpm mock:supabase`.
 *
 * Runs on plain Node (native type stripping), so this file and everything it imports
 * use erasable TypeScript only and relative imports with explicit `.ts` extensions.
 *
 * Every request is resolved by the same MSW handlers the unit tests use, including the
 * fake Resend API (the mocked build sets RESEND_BASE_URL=<this server>/resend, so
 * contact-form emails land in the `emails` list of the /__db snapshot). Test-only
 * control endpoints:
 *   GET  /__health   → 200 {"ok":true}
 *   POST /__reset    → reseed; optional JSON body {"empty": true} for no rows at all
 *   GET  /__db       → JSON snapshot of every table and stored object
 *   POST /__outage   → JSON body {"down": true} makes every Supabase route answer 503
 *                      (simulates an unreachable database); {"down": false} restores it.
 */
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { getResponse } from "msw";
import { resetDb, snapshotDb } from "./db.ts";
import { handlers } from "./handlers.ts";

const port = Number(process.env.MOCK_SUPABASE_PORT ?? 54999);

const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,HEAD,POST,PATCH,PUT,DELETE,OPTIONS",
  "access-control-allow-headers": "*",
  "access-control-expose-headers": "content-range",
};

type Body = Uint8Array<ArrayBuffer>;

async function readBody(req: IncomingMessage): Promise<Body> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return Uint8Array.from(Buffer.concat(chunks));
}

function toFetchRequest(req: IncomingMessage, body: Body | undefined) {
  const url = new URL(req.url ?? "/", `http://${req.headers.host ?? `127.0.0.1:${port}`}`);
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) value.forEach((item) => headers.append(name, item));
    else if (value !== undefined) headers.set(name, value);
  }
  return new Request(url, { method: req.method, headers, body: body?.length ? body : undefined });
}

async function send(res: ServerResponse, response: Response) {
  const headers: Record<string, string | string[]> = { ...CORS_HEADERS };
  response.headers.forEach((value, name) => {
    if (name !== "set-cookie") headers[name] = value;
  });
  const cookies = response.headers.getSetCookie();
  if (cookies.length) headers["set-cookie"] = cookies;

  res.writeHead(response.status, headers);
  res.end(Buffer.from(await response.arrayBuffer()));
}

const json = (status: number, body: unknown) => Response.json(body, { status });

let outage = false;

function parseJson(body: Body | undefined): Record<string, unknown> {
  return body?.length ? JSON.parse(Buffer.from(body).toString("utf8")) : {};
}

function handleControl(method: string, pathname: string, body: Body | undefined) {
  if (method === "GET" && pathname === "/__health") return json(200, { ok: true });
  if (method === "GET" && pathname === "/__db") return json(200, snapshotDb());
  if (method === "POST" && pathname === "/__reset") {
    resetDb({ empty: Boolean(parseJson(body).empty) });
    return json(200, { ok: true });
  }
  if (method === "POST" && pathname === "/__outage") {
    outage = Boolean(parseJson(body).down);
    return json(200, { ok: true, down: outage });
  }
  return null;
}

const server = createServer(async (req, res) => {
  try {
    const method = req.method ?? "GET";
    if (method === "OPTIONS") return send(res, new Response(null, { status: 204 }));

    const hasBody = method !== "GET" && method !== "HEAD";
    const body = hasBody ? await readBody(req) : undefined;
    const pathname = new URL(req.url ?? "/", "http://localhost").pathname;

    const control = handleControl(method, pathname, body);
    if (control) return send(res, control);
    if (outage) return send(res, json(503, { message: "Service Unavailable (simulated outage)" }));

    const request = toFetchRequest(req, body);
    const response = await getResponse(handlers, request);
    await send(
      res,
      response ?? json(404, { message: `No mock handler for ${method} ${pathname}` }),
    );
  } catch (error) {
    console.error("[mock-supabase]", error);
    await send(res, json(500, { message: error instanceof Error ? error.message : String(error) }));
  }
});

server.listen(port, () => {
  console.log(`[mock-supabase] listening on http://127.0.0.1:${port}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
