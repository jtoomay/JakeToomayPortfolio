import { deferred, renderUi } from "@test/render";
import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { FormState } from "@/lib/types";
import { useFormAction } from "./use-form-action";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

function Harness({ action }: { action: Action }) {
  const { state, onSubmit, isPending } = useFormAction(action, { status: "idle" });
  return (
    <form onSubmit={onSubmit} aria-label="harness">
      <input name="title" aria-label="Title" />
      <button type="submit">Save</button>
      <p data-testid="status">{isPending ? "pending" : state.status}</p>
      {state.message ? <p role="alert">{state.message}</p> : null}
    </form>
  );
}

describe("useFormAction", () => {
  it("dispatches the form's data with the previous state", async () => {
    const action = vi.fn<Action>().mockResolvedValue({ status: "success" });
    const { user } = renderUi(<Harness action={action} />);

    await user.type(screen.getByLabelText("Title"), "Bakery");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.getByTestId("status")).toHaveTextContent("success"));
    const [previous, data] = action.mock.calls[0];
    expect(previous).toEqual({ status: "idle" });
    expect(data.get("title")).toBe("Bakery");
  });

  it("reports pending while the action runs", async () => {
    const pending = deferred<FormState>();
    const { user } = renderUi(<Harness action={() => pending.promise} />);

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("pending")).toBeInTheDocument();

    pending.resolve({ status: "error", message: "Nope" });
    expect(await screen.findByRole("alert")).toHaveTextContent("Nope");
  });

  it("keeps typed values after an error (unlike a form action prop)", async () => {
    const action = vi.fn<Action>().mockResolvedValue({ status: "error", message: "Fix it" });
    const { user } = renderUi(<Harness action={action} />);

    await user.type(screen.getByLabelText("Title"), "Draft title");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await screen.findByRole("alert");
    expect(screen.getByLabelText("Title")).toHaveValue("Draft title");
  });
});
