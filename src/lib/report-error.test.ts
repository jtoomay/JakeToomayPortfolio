// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { reportError, toError } from "./report-error";

afterEach(() => vi.restoreAllMocks());

describe("toError", () => {
  it("returns real Errors unchanged", () => {
    const error = new Error("boom");
    expect(toError(error)).toBe(error);
  });

  it("turns a Supabase error object into a readable Error", () => {
    const supabaseError = {
      message: "relation missing",
      code: "42P01",
      details: "projects",
      hint: "run migrations",
    };
    const error = toError(supabaseError);

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe("relation missing · code 42P01 · details: projects · hint: run migrations");
    expect(error.cause).toBe(supabaseError);
  });

  it("skips empty fields", () => {
    expect(toError({ message: "fetch failed", code: "", details: null, hint: null }).message).toBe(
      "fetch failed",
    );
  });

  it("names objects without a message", () => {
    expect(toError({}).message).toBe("Unknown error");
  });

  it("wraps strings and other values", () => {
    expect(toError("plain failure").message).toBe("plain failure");
    expect(toError(undefined).message).toBe("undefined");
    expect(toError(42).message).toBe("42");
  });
});

describe("reportError", () => {
  it("logs one readable line with its context, plus the Error", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new Error("boom");

    reportError(error, { message: "Failed to save project", path: "projects/a.png" });

    expect(log).toHaveBeenCalledWith('Failed to save project: boom {"path":"projects/a.png"}', error);
  });

  it("never logs a Supabase error as an empty object", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    reportError(
      { message: "TypeError: fetch failed", details: "", hint: "", code: "" },
      { message: "Failed to load projects" },
    );

    expect(log).toHaveBeenCalledWith("Failed to load projects: TypeError: fetch failed", expect.any(Error));
  });

  it("logs without context", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    reportError("plain failure");

    expect(log).toHaveBeenCalledWith("plain failure", expect.objectContaining({ message: "plain failure" }));
  });

  it("uses console.warn for handled failures", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    reportError(new Error("offline"), { message: "Failed to load testimonials" }, { level: "warn" });

    expect(warn).toHaveBeenCalledWith("Failed to load testimonials: offline", expect.any(Error));
    expect(error).not.toHaveBeenCalled();
  });
});
