import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { reportError } from "@/lib/report-error";
import GlobalError from "./global-error";

vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }));
vi.mock("./globals.css", () => ({}));

function mockColorScheme(dark: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({ matches: dark && query === "(prefers-color-scheme: dark)" })),
  );
}

// GlobalError renders its own <html>; mount it into the document so React can hydrate onto it.
function renderGlobalError(error: Error, retry = vi.fn()) {
  render(<GlobalError error={error} retry={retry} />, { container: document, hydrate: false } as never);
  return retry;
}

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
});

describe("GlobalError", () => {
  it("reports the error and offers a retry and a way home", async () => {
    mockColorScheme(false);
    const error = Object.assign(new Error("root layout failed"), { digest: "d1" });
    const retry = renderGlobalError(error);

    expect(reportError).toHaveBeenCalledWith(error, { boundary: "global", digest: "d1" });
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong.");
    expect(screen.queryByText(/root layout failed/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");

    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it("uses the saved theme", () => {
    mockColorScheme(true);
    window.localStorage.setItem("theme", "light");
    renderGlobalError(new Error("boom"));

    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("defaults to dark regardless of the OS color scheme", () => {
    mockColorScheme(false);
    window.localStorage.setItem("theme", "system");
    renderGlobalError(new Error("boom"));

    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("defaults to dark when storage is blocked", () => {
    mockColorScheme(false);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    renderGlobalError(new Error("boom"));

    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});
