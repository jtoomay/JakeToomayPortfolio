import { deferred, renderUi } from "@test/render";
import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmButton } from "./confirm-button";

function renderButton(props: Partial<Parameters<typeof ConfirmButton>[0]> = {}) {
  const action = vi.fn(async () => {});
  const result = renderUi(<ConfirmButton action={action} label="Delete project" {...props} />);
  return { ...result, action };
}

describe("ConfirmButton", () => {
  it("does nothing on the first tap except ask for confirmation", async () => {
    const { user, action } = renderButton();

    await user.click(screen.getByRole("button", { name: "Delete project" }));

    expect(action).not.toHaveBeenCalled();
    const group = screen.getByRole("group", { name: "Delete project" });
    expect(group).toHaveTextContent("This can't be undone.");
    expect(screen.getByRole("button", { name: "Yes, delete" })).toHaveFocus();
  });

  it("runs the action on confirm", async () => {
    const { user, action } = renderButton();

    await user.click(screen.getByRole("button", { name: "Delete project" }));
    await user.click(screen.getByRole("button", { name: "Yes, delete" }));

    await waitFor(() => expect(action).toHaveBeenCalledTimes(1));
  });

  it("can be cancelled", async () => {
    const { user, action } = renderButton();

    await user.click(screen.getByRole("button", { name: "Delete project" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(action).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Delete project" })).toBeInTheDocument();
  });

  it("uses a custom prompt and confirm label", async () => {
    const { user } = renderButton({ prompt: "Archive it?", confirmLabel: "Yes, archive" });

    await user.click(screen.getByRole("button", { name: "Delete project" }));

    expect(screen.getByText("Archive it?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Yes, archive" })).toBeInTheDocument();
  });

  it("disables both buttons while the action runs", async () => {
    const pending = deferred<void>();
    const { user } = renderButton({ action: () => pending.promise });

    await user.click(screen.getByRole("button", { name: "Delete project" }));
    await user.click(screen.getByRole("button", { name: "Yes, delete" }));

    const working = await screen.findByRole("button", { name: "Working…" });
    expect(working).toBeDisabled();
    expect(working).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();

    pending.resolve();
    expect(await screen.findByRole("button", { name: "Yes, delete" })).toBeEnabled();
  });
});
