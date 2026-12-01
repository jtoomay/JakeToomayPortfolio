/**
 * The single place errors are reported from.
 * When Sentry is added, call `Sentry.captureException(error, { extra: context })` here
 * and every caller is covered automatically.
 */
export function reportError(error: unknown, context?: Record<string, unknown>) {
  console.error(error, context ?? "");
}
