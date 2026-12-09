/**
 * MSW handlers that fake the parts of Supabase this app calls: PostgREST tables and
 * RPCs, GoTrue password/refresh/user/logout, and the `project-images` storage bucket.
 *
 * Handlers match on path only (`*\/rest/v1/...`), so the same set serves unit tests
 * (http://supabase.test) and the e2e mock server (http://127.0.0.1:54999).
 * Row-level security from the migration is mirrored: anon and non-admin users only
 * read published rows, and only admins write.
 *
 * Loaded by plain Node too (see http-server.ts): erasable TypeScript and relative
 * `.ts` imports only. Keep this file in sync with supabase/migrations.
 */
import { http, HttpResponse } from "msw";
import { issueSession, publicUser, roleFor, type Role } from "./auth.ts";
import { db, storageKey, type TableName } from "./db.ts";

type Row = Record<string, unknown>;

const REST = "*/rest/v1";
const AUTH = "*/auth/v1";
const STORAGE = "*/storage/v1";

export const PROJECT_IMAGES_BUCKET = "project-images";
const BUCKET_FILE_SIZE_LIMIT = 5 * 1024 * 1024;
const BUCKET_MIME_TYPES = ["image/png", "image/jpeg", "image/webp", "image/avif"];
const RATE_LIMIT = { max: 3, windowMs: 10 * 60 * 1000 };

/** 1x1 transparent PNG served for every public project image. */
export const PLACEHOLDER_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

/* -------------------------------------------------------------------------- */
/* Table definitions (defaults, constraints and RLS from the migration)       */
/* -------------------------------------------------------------------------- */

type TableSpec = {
  defaults: () => Row;
  required: string[];
  unique: string[];
  hasUpdatedAt: boolean;
  check?: (row: Row) => string | null;
  canRead: (row: Row, role: Role, userId: string | undefined) => boolean;
  canInsert: (role: Role) => boolean;
  canModify: (role: Role) => boolean;
};

const isAdmin = (role: Role) => role === "admin";
const publishedOrAdmin = (row: Row, role: Role) => row.published === true || isAdmin(role);

const TABLES: Record<TableName, TableSpec> = {
  projects: {
    defaults: () => ({
      summary: "",
      description: "",
      tags: [],
      image_path: null,
      live_url: null,
      featured: false,
      sort_order: 0,
      published: false,
    }),
    required: ["slug", "title"],
    unique: ["slug"],
    hasUpdatedAt: true,
    check: (row) => {
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(row.slug))) return "projects_slug_check";
      if (row.live_url !== null && !/^https?:\/\//i.test(String(row.live_url))) {
        return "projects_live_url_check";
      }
      return null;
    },
    canRead: publishedOrAdmin,
    canInsert: isAdmin,
    canModify: isAdmin,
  },
  testimonials: {
    defaults: () => ({ role: null, sort_order: 0, published: false }),
    required: ["name", "quote"],
    unique: [],
    hasUpdatedAt: true,
    canRead: publishedOrAdmin,
    canInsert: isAdmin,
    canModify: isAdmin,
  },
  contact_submissions: {
    defaults: () => ({ company: null, budget_range: null, status: "new", ip_hash: null }),
    required: ["name", "email", "project_type", "message"],
    unique: [],
    hasUpdatedAt: false,
    canRead: (_row, role) => isAdmin(role),
    // No insert policy: rows only arrive through rpc/submit_contact.
    canInsert: () => false,
    canModify: isAdmin,
  },
  admins: {
    defaults: () => ({}),
    required: ["user_id"],
    unique: ["user_id"],
    hasUpdatedAt: false,
    canRead: (row, _role, userId) => row.user_id === userId,
    canInsert: () => false,
    canModify: () => false,
  },
};

const rowsOf = (table: TableName) => db[table] as unknown as Row[];

function setRows(table: TableName, rows: Row[]) {
  (db as unknown as Record<TableName, Row[]>)[table] = rows;
}

function tableFrom(name: unknown): TableName | null {
  return typeof name === "string" && name in TABLES ? (name as TableName) : null;
}

/* -------------------------------------------------------------------------- */
/* PostgREST query parsing                                                    */
/* -------------------------------------------------------------------------- */

class QueryError extends Error {}

const NON_FILTER_PARAMS = new Set(["select", "order", "limit", "offset", "columns", "on_conflict"]);

const serialize = (value: unknown) => (value === null || value === undefined ? "null" : String(value));

function matchesFilter(actual: unknown, operator: string, expected: string) {
  switch (operator) {
    case "eq":
      return serialize(actual) === expected;
    case "neq":
      return serialize(actual) !== expected;
    case "is":
      return serialize(actual) === expected;
    case "in":
      return expected
        .replace(/^\(|\)$/g, "")
        .split(",")
        .includes(serialize(actual));
    case "gt":
      return compareValues(actual, expected) > 0;
    case "gte":
      return compareValues(actual, expected) >= 0;
    case "lt":
      return compareValues(actual, expected) < 0;
    case "lte":
      return compareValues(actual, expected) <= 0;
    default:
      throw new QueryError(`Unsupported filter operator "${operator}" in the MSW fake`);
  }
}

function applyFilters(rows: Row[], params: URLSearchParams) {
  const filters = [...params].filter(([column]) => !NON_FILTER_PARAMS.has(column));
  return rows.filter((row) =>
    filters.every(([column, expression]) => {
      const dot = expression.indexOf(".");
      if (dot === -1) throw new QueryError(`Malformed filter "${column}=${expression}"`);
      return matchesFilter(row[column], expression.slice(0, dot), expression.slice(dot + 1));
    }),
  );
}

function compareValues(a: unknown, b: unknown) {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "number") return a - Number(b);
  return String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0;
}

function applyOrder(rows: Row[], order: string | null) {
  if (!order) return rows;
  const terms = order.split(",").map((term) => {
    const [column, direction = "asc"] = term.split(".");
    return { column, descending: direction === "desc" };
  });
  return [...rows].sort((a, b) => {
    for (const { column, descending } of terms) {
      const result = compareValues(a[column], b[column]);
      if (result !== 0) return descending ? -result : result;
    }
    return 0;
  });
}

function applyRange(rows: Row[], params: URLSearchParams) {
  const offset = Number(params.get("offset") ?? 0);
  const limit = params.get("limit");
  return rows.slice(offset, limit === null ? undefined : offset + Number(limit));
}

function applySelect(rows: Row[], select: string | null) {
  const columns = (select ?? "*").split(",").map((column) => column.trim());
  if (columns.includes("*")) return rows.map((row) => structuredClone(row));
  return rows.map((row) => Object.fromEntries(columns.map((column) => [column, row[column] ?? null])));
}

/* -------------------------------------------------------------------------- */
/* PostgREST responses                                                        */
/* -------------------------------------------------------------------------- */

function pgError(status: number, code: string, message: string, details: string | null = null) {
  return HttpResponse.json({ code, message, details, hint: null }, { status });
}

const unknownTable = (name: unknown) =>
  pgError(404, "PGRST205", `Could not find the table 'public.${String(name)}' in the schema cache`);

const rlsViolation = (table: TableName, role: Role) =>
  pgError(
    role === "anon" ? 401 : 403,
    "42501",
    `new row violates row-level security policy for table "${table}"`,
  );

const prefers = (request: Request, preference: string) =>
  (request.headers.get("prefer") ?? "").includes(preference);

function respondWithRows(request: Request, rows: Row[], status: number, total = rows.length) {
  const headers = new Headers({
    "content-range": rows.length ? `0-${rows.length - 1}/${total}` : `*/${total}`,
  });

  if ((request.headers.get("accept") ?? "").includes("vnd.pgrst.object")) {
    if (rows.length !== 1) {
      return pgError(
        406,
        "PGRST116",
        "JSON object requested, multiple (or no) rows returned",
        `The result contains ${rows.length} rows`,
      );
    }
    return HttpResponse.json(rows[0], { status, headers });
  }
  if (request.method === "HEAD") return new HttpResponse(null, { status, headers });
  return HttpResponse.json(rows, { status, headers });
}

/** Writes answer with the rows only when asked (`Prefer: return=representation`). */
function respondToWrite(request: Request, rows: Row[], status: number) {
  if (!prefers(request, "return=representation")) {
    return new HttpResponse(null, { status: status === 201 ? 201 : 204 });
  }
  return respondWithRows(request, applySelect(rows, new URL(request.url).searchParams.get("select")), status);
}

function constraintViolation(table: TableName, row: Row, others: Row[]) {
  const spec = TABLES[table];
  const missing = spec.required.find((column) => row[column] === null || row[column] === undefined);
  if (missing) {
    return pgError(
      400,
      "23502",
      `null value in column "${missing}" of relation "${table}" violates not-null constraint`,
    );
  }
  const duplicate = spec.unique.find((column) =>
    others.some((other) => other.id !== row.id && other[column] === row[column]),
  );
  if (duplicate) {
    return pgError(
      409,
      "23505",
      `duplicate key value violates unique constraint "${table}_${duplicate}_key"`,
      `Key (${duplicate})=(${String(row[duplicate])}) already exists.`,
    );
  }
  const failedCheck = spec.check?.(row);
  if (failedCheck) {
    return pgError(
      400,
      "23514",
      `new row for relation "${table}" violates check constraint "${failedCheck}"`,
    );
  }
  return null;
}

/** Rows the caller may see (RLS) that match the request's filters. */
function visibleMatches(request: Request, table: TableName) {
  const { role, user } = roleFor(request);
  const params = new URL(request.url).searchParams;
  const visible = rowsOf(table).filter((row) => TABLES[table].canRead(row, role, user?.id));
  return { role, params, rows: applyFilters(visible, params) };
}

/** Wraps a table handler with table lookup and filter-error handling. */
function tableRoute(resolve: (request: Request, table: TableName) => Promise<Response> | Response) {
  return async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
    const table = tableFrom(params.table);
    if (!table) return unknownTable(params.table);
    try {
      return await resolve(request, table);
    } catch (error) {
      if (error instanceof QueryError) return pgError(400, "PGRST100", error.message);
      throw error;
    }
  };
}

function selectRows(request: Request, table: TableName) {
  const { params, rows } = visibleMatches(request, table);
  const ordered = applyOrder(rows, params.get("order"));
  const page = applyRange(ordered, params);
  return respondWithRows(request, applySelect(page, params.get("select")), 200, rows.length);
}

async function insertRows(request: Request, table: TableName) {
  const spec = TABLES[table];
  const { role } = roleFor(request);
  if (!spec.canInsert(role)) return rlsViolation(table, role);

  const body = (await request.json()) as Row | Row[];
  const timestamp = new Date().toISOString();
  const inserted = (Array.isArray(body) ? body : [body]).map((input) => ({
    id: crypto.randomUUID(),
    ...spec.defaults(),
    created_at: timestamp,
    ...(spec.hasUpdatedAt ? { updated_at: timestamp } : {}),
    ...input,
  }));

  const existing = rowsOf(table);
  for (const [index, row] of inserted.entries()) {
    const violation = constraintViolation(table, row, [...existing, ...inserted.slice(0, index)]);
    if (violation) return violation;
  }

  setRows(table, [...existing, ...inserted]);
  return respondToWrite(request, inserted, 201);
}

async function updateRows(request: Request, table: TableName) {
  const spec = TABLES[table];
  const { role, rows } = visibleMatches(request, table);
  // RLS hides rows the caller can't modify, so the update silently matches nothing.
  const targets = spec.canModify(role) ? rows : [];
  const patch = (await request.json()) as Row;
  const timestamp = new Date().toISOString();

  const updated = targets.map((row) => ({
    ...row,
    ...patch,
    ...(spec.hasUpdatedAt ? { updated_at: timestamp } : {}),
  }));
  const untouched = rowsOf(table).filter((row) => !targets.includes(row));
  for (const row of updated) {
    const violation = constraintViolation(table, row, [...untouched, ...updated]);
    if (violation) return violation;
  }

  setRows(
    table,
    rowsOf(table).map((row) => updated[targets.indexOf(row)] ?? row),
  );
  return respondToWrite(request, updated, 200);
}

function deleteRows(request: Request, table: TableName) {
  const { role, rows } = visibleMatches(request, table);
  const targets = TABLES[table].canModify(role) ? rows : [];
  setRows(
    table,
    rowsOf(table).filter((row) => !targets.includes(row)),
  );
  return respondToWrite(request, targets, 200);
}

/* -------------------------------------------------------------------------- */
/* RPCs                                                                       */
/* -------------------------------------------------------------------------- */

type SubmitContactArgs = {
  p_name: string;
  p_email: string;
  p_project_type: string;
  p_message: string;
  p_ip_hash?: string | null;
  p_budget_range?: string | null;
  p_company?: string | null;
};

async function submitContact(request: Request) {
  const args = (await request.json()) as SubmitContactArgs;
  if (!args.p_ip_hash) return pgError(400, "P0001", "ip_hash_required");

  const windowStart = Date.now() - RATE_LIMIT.windowMs;
  const recent = db.contact_submissions.filter(
    (row) => row.ip_hash === args.p_ip_hash && Date.parse(row.created_at) > windowStart,
  );
  if (recent.length >= RATE_LIMIT.max) return pgError(400, "P0001", "rate_limited");

  if (!/^[0-9a-f]{64}$/.test(args.p_ip_hash)) {
    return pgError(
      400,
      "23514",
      'new row for relation "contact_submissions" violates check constraint "contact_submissions_ip_hash_check"',
    );
  }

  const row = {
    id: crypto.randomUUID(),
    name: args.p_name,
    email: args.p_email,
    company: args.p_company ?? null,
    project_type: args.p_project_type,
    budget_range: args.p_budget_range ?? null,
    message: args.p_message,
    status: "new" as const,
    ip_hash: args.p_ip_hash,
    created_at: new Date().toISOString(),
  };
  const violation = constraintViolation("contact_submissions", row, db.contact_submissions);
  if (violation) return violation;

  db.contact_submissions.push(row);
  return HttpResponse.json(row.id);
}

/* -------------------------------------------------------------------------- */
/* Auth (GoTrue)                                                              */
/* -------------------------------------------------------------------------- */

function authError(status: number, code: string, message: string) {
  return HttpResponse.json({ code, error_code: code, msg: message }, { status });
}

async function issueToken(request: Request) {
  const grantType = new URL(request.url).searchParams.get("grant_type");
  const body = (await request.json()) as Record<string, string | undefined>;

  if (grantType === "password") {
    const user = db.users.find(
      (candidate) => candidate.email === body.email && candidate.password === body.password,
    );
    if (!user) return authError(400, "invalid_credentials", "Invalid login credentials");
    return HttpResponse.json(issueSession(user));
  }

  if (grantType === "refresh_token") {
    const userId = body.refresh_token && db.refreshTokens.get(body.refresh_token);
    const user = userId && db.users.find((candidate) => candidate.id === userId);
    if (!user) {
      return authError(400, "refresh_token_not_found", "Invalid Refresh Token: Refresh Token Not Found");
    }
    db.refreshTokens.delete(body.refresh_token as string);
    return HttpResponse.json(issueSession(user));
  }

  return authError(400, "unsupported_grant_type", `Unsupported grant type: ${grantType}`);
}

/* -------------------------------------------------------------------------- */
/* Storage                                                                    */
/* -------------------------------------------------------------------------- */

function storageError(status: number, error: string, message: string) {
  return HttpResponse.json({ statusCode: String(status), error, message }, { status });
}

/** `/storage/v1/object/<bucket>/<path...>` → { bucket, path } */
function objectLocation(request: Request) {
  const [, rest = ""] = new URL(request.url).pathname.split("/storage/v1/object/");
  const [bucket, ...path] = rest.split("/").map(decodeURIComponent);
  return { bucket, path: path.join("/") };
}

async function uploadedFile(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const file = [...form.values()].find((value): value is File => typeof value !== "string");
    return { contentType: file?.type ?? "", size: file?.size ?? 0 };
  }
  const bytes = await request.arrayBuffer();
  return { contentType, size: bytes.byteLength };
}

async function uploadObject(request: Request) {
  const { bucket, path } = objectLocation(request);
  if (bucket !== PROJECT_IMAGES_BUCKET) return storageError(404, "Bucket not found", "Bucket not found");

  const { role } = roleFor(request);
  if (!isAdmin(role)) {
    return storageError(403, "Unauthorized", "new row violates row-level security policy");
  }

  const file = await uploadedFile(request);
  if (!BUCKET_MIME_TYPES.includes(file.contentType)) {
    return storageError(415, "invalid_mime_type", `mime type ${file.contentType} is not supported`);
  }
  if (file.size > BUCKET_FILE_SIZE_LIMIT) {
    return storageError(413, "Payload too large", "The object exceeded the maximum allowed size");
  }

  const key = storageKey(bucket, path);
  if (db.storage.has(key) && request.headers.get("x-upsert") !== "true") {
    return storageError(409, "Duplicate", "The resource already exists");
  }

  db.storage.set(key, { bucket, path, ...file, createdAt: new Date().toISOString() });
  return HttpResponse.json({ Id: crypto.randomUUID(), Key: key });
}

async function removeObjects(request: Request) {
  const { bucket } = objectLocation(request);
  const { role } = roleFor(request);
  const { prefixes = [] } = (await request.json()) as { prefixes?: string[] };

  // Without the admin select policy, objects are invisible and nothing is removed.
  const removed = isAdmin(role) ? prefixes.filter((path) => db.storage.delete(storageKey(bucket, path))) : [];
  return HttpResponse.json(removed.map((name) => ({ name, bucket_id: bucket })));
}

function publicObject(request: Request) {
  const { path } = objectLocation(request);
  if (!path.startsWith(`${PROJECT_IMAGES_BUCKET}/`)) {
    return storageError(404, "not_found", "Object not found");
  }
  return new HttpResponse(PLACEHOLDER_PNG, {
    headers: { "content-type": "image/png", "cache-control": "public, max-age=31536000" },
  });
}

/* -------------------------------------------------------------------------- */
/* Resend (contact-form notifications)                                        */
/* -------------------------------------------------------------------------- */

/**
 * `POST /emails`. Matched on path like the Supabase routes, so it serves both
 * https://api.resend.com (unit tests) and RESEND_BASE_URL=<mock server>/resend (e2e).
 */
export const RESEND_EMAILS = "*/emails";

function resendError(status: number, name: string, message: string) {
  return HttpResponse.json({ statusCode: status, name, message }, { status });
}

async function sendEmail(request: Request) {
  if (!request.headers.get("authorization")?.startsWith("Bearer re_")) {
    return resendError(401, "validation_error", "API key is invalid");
  }

  const body = (await request.json()) as Record<string, unknown>;
  const missing = ["from", "to", "subject"].find((field) => !body[field]);
  if (missing) return resendError(422, "missing_required_field", `Missing \`${missing}\` field.`);
  if (!body.html && !body.text) {
    return resendError(422, "missing_required_field", "Missing `html` or `text` field.");
  }

  const email = { ...body, id: crypto.randomUUID(), created_at: new Date().toISOString() };
  db.emails.push(email as (typeof db.emails)[number]);
  return HttpResponse.json({ id: email.id });
}

/* -------------------------------------------------------------------------- */
/* Handlers                                                                   */
/* -------------------------------------------------------------------------- */

export const handlers = [
  // RPCs first so `/rpc/<fn>` never reaches the table routes.
  http.post(`${REST}/rpc/submit_contact`, ({ request }) => submitContact(request)),
  http.post(`${REST}/rpc/is_admin`, ({ request }) => HttpResponse.json(roleFor(request).role === "admin")),
  http.all(`${REST}/rpc/:fn`, ({ params }) =>
    pgError(404, "PGRST202", `Could not find the function public.${String(params.fn)} in the schema cache`),
  ),

  http.get(`${REST}/:table`, tableRoute(selectRows)),
  http.head(`${REST}/:table`, tableRoute(selectRows)),
  http.post(`${REST}/:table`, tableRoute(insertRows)),
  http.patch(`${REST}/:table`, tableRoute(updateRows)),
  http.delete(`${REST}/:table`, tableRoute(deleteRows)),

  http.post(`${AUTH}/token`, ({ request }) => issueToken(request)),
  http.get(`${AUTH}/user`, ({ request }) => {
    const { user } = roleFor(request);
    return user
      ? HttpResponse.json(publicUser(user))
      : authError(403, "bad_jwt", "invalid JWT: unable to parse or verify signature");
  }),
  http.post(`${AUTH}/logout`, ({ request }) => {
    const { user } = roleFor(request);
    for (const [token, userId] of db.refreshTokens) {
      if (userId === user?.id) db.refreshTokens.delete(token);
    }
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${STORAGE}/object/public/*`, ({ request }) => publicObject(request)),
  http.post(`${STORAGE}/object/*`, ({ request }) => uploadObject(request)),
  http.delete(`${STORAGE}/object/:bucket`, ({ request }) => removeObjects(request)),

  http.post(RESEND_EMAILS, ({ request }) => sendEmail(request)),
];
