import { intersect } from "@test/mocks/browser";
import { setSearchParams } from "@test/mocks/next";
import { deferred, renderUi, type User } from "@test/render";
import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { submitContact } from "@/actions/contact";
import type { ContactState } from "@/lib/types";
import { ContactForm } from "./contact-form";

vi.mock("@/actions/contact", () => ({ submitContact: vi.fn() }));

const projectType = () => screen.getByLabelText("What do you need?") as HTMLSelectElement;
const sendButton = () => screen.getByRole("button", { name: /send message/i });

async function fillAndSend(user: User) {
  await user.type(screen.getByLabelText("Name"), "Ada Lovelace");
  await user.type(screen.getByLabelText("Email"), "ada@example.com");
  await user.selectOptions(projectType(), "web-app");
  await user.selectOptions(screen.getByLabelText(/Budget/), "3k-10k");
  await user.type(screen.getByLabelText("Tell me about the project"), "An ordering app, please.");
  await user.click(sendButton());
}

function respondWith(state: ContactState) {
  vi.mocked(submitContact).mockResolvedValue(state);
}

describe("project type preselection", () => {
  it("preselects a known ?type=", () => {
    setSearchParams("type=web-app");
    renderUi(<ContactForm />);
    expect(projectType()).toHaveValue("web-app");
  });

  it.each(["", "type=spaceship"])("leaves the select empty for %j", (query) => {
    setSearchParams(query);
    renderUi(<ContactForm />);
    expect(projectType()).toHaveValue("");
  });
});

describe("submitting", () => {
  it("sends every field plus the time the form was opened", async () => {
    respondWith({ status: "idle" });
    const before = Date.now();
    const { user } = renderUi(<ContactForm />);

    await fillAndSend(user);

    await waitFor(() => expect(submitContact).toHaveBeenCalledTimes(1));
    const [previous, data] = vi.mocked(submitContact).mock.calls[0];
    expect(previous).toEqual({ status: "idle" });
    expect(Object.fromEntries(data)).toMatchObject({
      name: "Ada Lovelace",
      email: "ada@example.com",
      projectType: "web-app",
      budget: "3k-10k",
      message: "An ordering app, please.",
      website: "",
    });
    expect(Number(data.get("startedAt"))).toBeGreaterThanOrEqual(before);
  });

  it("disables the button while sending", async () => {
    const pending = deferred<ContactState>();
    vi.mocked(submitContact).mockReturnValue(pending.promise);
    const { user } = renderUi(<ContactForm />);

    await fillAndSend(user);

    expect(await screen.findByRole("button", { name: "Sending…" })).toBeDisabled();
    pending.resolve({ status: "idle" });
    await waitFor(() => expect(sendButton()).toBeEnabled());
  });

  it("shows field errors tied to their inputs and keeps what was typed", async () => {
    respondWith({
      status: "error",
      message: "Please fix the highlighted fields.",
      errors: { email: "Please enter a valid email address.", message: "Tell me a little more." },
    });
    const { user } = renderUi(<ContactForm />);

    await fillAndSend(user);

    expect(await screen.findByRole("alert")).toHaveTextContent("Please fix the highlighted fields.");
    const email = screen.getByLabelText("Email");
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveAccessibleDescription("Please enter a valid email address.");
    expect(screen.getByLabelText("Tell me about the project")).toHaveAccessibleDescription(
      "Tell me a little more.",
    );
    expect(screen.getByLabelText("Name")).toHaveValue("Ada Lovelace");
    expect(screen.getByLabelText("Name")).not.toHaveAttribute("aria-invalid");
  });

  it("replaces the form with a focused success message", async () => {
    respondWith({ status: "success", message: "Thanks!" });
    const { user } = renderUi(<ContactForm />);

    await fillAndSend(user);

    const status = await screen.findByRole("status");
    expect(status).toHaveTextContent("Message sent.");
    await waitFor(() => expect(status).toHaveFocus());
    expect(screen.queryByRole("button", { name: /send message/i })).not.toBeInTheDocument();
  });
});

describe("spam protection", () => {
  it("hides the honeypot from assistive tech and keyboard users", () => {
    const { container } = renderUi(<ContactForm />);
    const honeypot = container.querySelector<HTMLInputElement>('input[name="website"]')!;

    expect(honeypot.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(honeypot).toHaveAttribute("tabindex", "-1");
    expect(screen.queryByRole("textbox", { name: "Website" })).not.toBeInTheDocument();
  });
});

describe("mobile CTA bar", () => {
  it("is hidden while the form is on screen", () => {
    const { container, unmount } = renderUi(<ContactForm />);
    const root = document.documentElement;

    intersect(container.firstElementChild!, true);
    expect(root).toHaveAttribute("data-cta-hidden");

    intersect(container.firstElementChild!, false);
    expect(root).not.toHaveAttribute("data-cta-hidden");

    intersect(container.firstElementChild!, true);
    unmount();
    expect(root).not.toHaveAttribute("data-cta-hidden");
  });
});
