/**
 * One-line overrides that make a Supabase endpoint fail, for error-path tests.
 * They're prepended with `server.use()` and cleared after each test by test/setup.ts.
 */
import { http, HttpResponse } from "msw";
import { RESEND_EMAILS } from "./handlers";
import { server } from "./server";

type Method = "get" | "head" | "post" | "patch" | "delete";

const databaseError = (message: string) =>
  HttpResponse.json({ code: "XX000", message, details: null, hint: null }, { status: 500 });

/** Fails a PostgREST table route, e.g. `failTable("patch", "projects")`. */
export function failTable(method: Method, table: string, message = `${table} ${method} failed`) {
  server.use(http[method](`*/rest/v1/${table}`, () => databaseError(message)));
  return message;
}

export function failRpc(fn: string, message = `${fn} failed`) {
  server.use(http.post(`*/rest/v1/rpc/${fn}`, () => databaseError(message)));
  return message;
}

/** Makes the fake Resend API reject every email, like an outage or a revoked key. */
export function failResend(message = "Resend is unavailable") {
  server.use(
    http.post(RESEND_EMAILS, () =>
      HttpResponse.json({ statusCode: 500, name: "application_error", message }, { status: 500 }),
    ),
  );
  return message;
}

export function failStorage(method: "post" | "delete", message = `storage ${method} failed`) {
  server.use(
    http[method]("*/storage/v1/object/*", () =>
      HttpResponse.json({ statusCode: "500", error: "internal", message }, { status: 500 }),
    ),
  );
  return message;
}
