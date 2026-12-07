import { screen } from "@testing-library/react";
import { renderUi } from "@test/render";
import { describe, expect, it, vi } from "vitest";
import { reportError } from "@/lib/report-error";
import { contactHref } from "@/lib/site";
import MarketingError from "./error";

vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }));

describe("MarketingError", () => {
  it("reports the error with its digest", () => {
    const error = Object.assign(new Error("boom"), { digest: "abc123" });
    renderUi(<MarketingError error={error} retry={() => {}} />);

    expect(reportError).toHaveBeenCalledWith(error, { boundary: "marketing", digest: "abc123" });
  });

  it("explains the problem without leaking the error message", () => {
    renderUi(<MarketingError error={new Error("secret internals")} retry={() => {}} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong on this page.");
    expect(screen.queryByText(/secret internals/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Book a free consult" })).toHaveAttribute("href", contactHref);
  });

  it("retries when asked", async () => {
    const retry = vi.fn();
    const { user } = renderUi(<MarketingError error={new Error("boom")} retry={retry} />);

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(retry).toHaveBeenCalledOnce();
  });
});
