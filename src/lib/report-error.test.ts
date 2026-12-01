// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { reportError } from "./report-error";

describe("reportError", () => {
  it("logs the error with its context", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new Error("boom");

    reportError(error, { message: "Failed to save project", path: "projects/a.png" });

    expect(log).toHaveBeenCalledWith(error, { message: "Failed to save project", path: "projects/a.png" });
    log.mockRestore();
  });

  it("logs without context", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    reportError("plain failure");

    expect(log).toHaveBeenCalledWith("plain failure", "");
    log.mockRestore();
  });
});
