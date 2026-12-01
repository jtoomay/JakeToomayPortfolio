// @vitest-environment node
import { describe, expect, it } from "vitest";
import { BUDGET_RANGES, PROJECT_TYPES, labelFor } from "./contact-options";

describe("labelFor", () => {
  it("returns the label for a known value", () => {
    expect(labelFor(PROJECT_TYPES, "mobile-app")).toBe("iOS / Android app");
    expect(labelFor(BUDGET_RANGES, "25k-plus")).toBe("$25k+");
  });

  it("falls back to the raw value when it isn't an option", () => {
    expect(labelFor(PROJECT_TYPES, "legacy-type")).toBe("legacy-type");
  });

  it("shows a dash when there is no value", () => {
    expect(labelFor(BUDGET_RANGES, null)).toBe("—");
  });
});

describe("options", () => {
  it.each([
    ["PROJECT_TYPES", PROJECT_TYPES],
    ["BUDGET_RANGES", BUDGET_RANGES],
  ])("%s values are unique and fit the database column (40 chars)", (_name, options) => {
    const values = options.map((option) => option.value);
    expect(new Set(values).size).toBe(values.length);
    values.forEach((value) => expect(value.length).toBeLessThanOrEqual(40));
  });
});
