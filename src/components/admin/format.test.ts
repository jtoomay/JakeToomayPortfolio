// @vitest-environment node
import { describe, expect, it } from "vitest";
import { formatDateTime } from "./format";

/** ICU uses narrow no-break spaces before AM/PM; compare with plain spaces. */
const plain = (text: string) => text.replace(/\s/g, " ");

describe("formatDateTime", () => {
  it("shows Central daylight time in summer", () => {
    expect(plain(formatDateTime("2026-07-04T17:30:00Z"))).toBe("Jul 4, 2026, 12:30 PM");
  });

  it("shows Central standard time in winter, including the date change", () => {
    expect(plain(formatDateTime("2026-12-01T03:15:00Z"))).toBe("Nov 30, 2026, 9:15 PM");
  });
});
