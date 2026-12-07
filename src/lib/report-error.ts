/**
 * The single place errors are reported from.
 * When Sentry is added, call `Sentry.captureException(error, { level, extra: context })` here
 * and every caller is covered automatically.
 */

export type ReportLevel = "error" | "warn";

type ErrorLike = { message?: unknown; code?: unknown; details?: unknown; hint?: unknown };

/**
 * Supabase returns plain objects (`{ message, code, details, hint }`), not Errors. Logged
 * as-is they show up as `{}` once Next replays them from a cached scope, so turn anything
 * into a real Error whose message carries every useful field.
 */
export function toError(value: unknown): Error {
  if (value instanceof Error) return value;

  if (typeof value === "object" && value !== null) {
    const { message, code, details, hint } = value as ErrorLike;
    const parts = [typeof message === "string" && message ? message : "Unknown error"];
    if (code) parts.push(`code ${String(code)}`);
    if (details) parts.push(`details: ${String(details)}`);
    if (hint) parts.push(`hint: ${String(hint)}`);
    return new Error(parts.join(" · "), { cause: value });
  }

  return new Error(typeof value === "string" && value ? value : String(value));
}

function describeContext(context: Record<string, unknown>) {
  const { message, ...rest } = context;
  const extra = Object.keys(rest).length > 0 ? ` ${JSON.stringify(rest)}` : "";
  return { prefix: typeof message === "string" ? message : null, extra };
}

/**
 * Logs one readable line (`<what failed>: <why> {context}`) plus the Error for its stack.
 * Use `level: "warn"` for expected, handled failures (the public site degrading while the
 * database is unreachable) so they don't surface as errors in the Next dev overlay.
 */
export function reportError(
  error: unknown,
  context: Record<string, unknown> = {},
  { level = "error" }: { level?: ReportLevel } = {},
) {
  const normalized = toError(error);
  const { prefix, extra } = describeContext(context);
  const summary = `${prefix ? `${prefix}: ` : ""}${normalized.message}${extra}`;
  console[level](summary, normalized);
}
