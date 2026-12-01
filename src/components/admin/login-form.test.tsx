import { deferred, renderUi } from "@test/render";
import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { signIn } from "@/actions/auth";
import type { FormState } from "@/lib/types";
import { LoginForm } from "./login-form";

vi.mock("@/actions/auth", () => ({ signIn: vi.fn() }));

async function submit(email = "jake@toomay.dev", password = "secret") {
  const { user } = renderUi(<LoginForm />);
  if (email) await user.type(screen.getByLabelText("Email"), email);
  if (password) await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("LoginForm", () => {
  it("submits the credentials", async () => {
    vi.mocked(signIn).mockResolvedValue({ status: "idle" });

    await submit();

    await waitFor(() => expect(signIn).toHaveBeenCalled());
    const data = vi.mocked(signIn).mock.calls[0][1];
    expect(Object.fromEntries(data)).toEqual({ email: "jake@toomay.dev", password: "secret" });
  });

  it("shows field errors on their inputs", async () => {
    vi.mocked(signIn).mockResolvedValue({
      status: "error",
      errors: { email: "Enter your email address.", password: "Enter your password." },
    });

    await submit("", "");

    const email = await screen.findByLabelText("Email");
    await waitFor(() => expect(email).toHaveAccessibleDescription("Enter your email address."));
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Password")).toHaveAccessibleDescription("Enter your password.");
  });

  it("announces a credentials error and keeps the email", async () => {
    vi.mocked(signIn).mockResolvedValue({ status: "error", message: "Incorrect email or password." });

    await submit();

    expect(await screen.findByRole("alert")).toHaveTextContent("Incorrect email or password.");
    expect(screen.getByLabelText("Email")).toHaveValue("jake@toomay.dev");
  });

  it("shows progress while signing in", async () => {
    const pending = deferred<FormState<"email" | "password">>();
    vi.mocked(signIn).mockReturnValue(pending.promise);

    await submit();

    expect(await screen.findByRole("button", { name: "Signing in…" })).toBeDisabled();
    pending.resolve({ status: "idle" });
    expect(await screen.findByRole("button", { name: "Sign in" })).toBeEnabled();
  });
});
