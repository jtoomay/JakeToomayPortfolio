// Shown in Central time (where the business is), not the server's timezone.
const dateTimeFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Chicago",
});

export function formatDateTime(iso: string) {
  return dateTimeFormat.format(new Date(iso));
}
