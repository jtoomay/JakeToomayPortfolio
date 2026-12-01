import { deferred, renderUi } from "@test/render";
import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { saveTestimonial, type TestimonialField } from "@/actions/testimonials";
import type { AdminTestimonial, FormState } from "@/lib/types";
import { TestimonialForm } from "./testimonial-form";

vi.mock("@/actions/testimonials", () => ({ saveTestimonial: vi.fn() }));

const TESTIMONIAL: AdminTestimonial = {
  id: "3d6f1c2a-5b7e-4f9a-8c1d-2e3f4a5b6c7d",
  name: "Sam Baker",
  role: null,
  quote: "Orders doubled.",
  published: true,
};

const submittedData = () => vi.mocked(saveTestimonial).mock.calls[0][1];

describe("adding", () => {
  it("submits a new testimonial and announces success", async () => {
    vi.mocked(saveTestimonial).mockResolvedValue({ status: "success", message: "Testimonial added." });
    const { user } = renderUi(<TestimonialForm />);

    await user.type(screen.getByLabelText("Quote"), "Great work.");
    await user.type(screen.getByLabelText("Name"), "Pat");
    await user.type(screen.getByLabelText("Role / company"), "Owner, Pat's Pies");
    await user.click(screen.getByRole("button", { name: "Add testimonial" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Testimonial added.");
    expect(Object.fromEntries(submittedData())).toEqual({
      quote: "Great work.",
      name: "Pat",
      role: "Owner, Pat's Pies",
    });
  });

  it("prefixes field ids with 'new'", () => {
    renderUi(<TestimonialForm />);
    expect(screen.getByLabelText("Quote")).toHaveAttribute("id", "new-quote");
  });
});

describe("editing", () => {
  it("prefills the fields, prefixes ids with the testimonial id and submits it", async () => {
    vi.mocked(saveTestimonial).mockResolvedValue({ status: "idle" });
    const { user } = renderUi(<TestimonialForm testimonial={TESTIMONIAL} />);

    expect(screen.getByLabelText("Quote")).toHaveValue("Orders doubled.");
    expect(screen.getByLabelText("Quote")).toHaveAttribute("id", `${TESTIMONIAL.id}-quote`);
    expect(screen.getByLabelText("Name")).toHaveValue("Sam Baker");
    expect(screen.getByLabelText("Role / company")).toHaveValue("");
    expect(screen.getByLabelText("Published (visible on the site)")).toBeChecked();

    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(saveTestimonial).toHaveBeenCalled());
    expect(submittedData().get("id")).toBe(TESTIMONIAL.id);
    expect(submittedData().get("published")).toBe("on");
  });
});

describe("feedback", () => {
  it("shows field errors tied to the prefixed inputs", async () => {
    vi.mocked(saveTestimonial).mockResolvedValue({
      status: "error",
      message: "Please fix the highlighted fields.",
      errors: { name: "Name is required.", quote: "Quote is required.", role: "Too long." },
    });
    const { user } = renderUi(<TestimonialForm testimonial={TESTIMONIAL} />);

    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Please fix the highlighted fields.");
    expect(screen.getByLabelText("Name")).toHaveAccessibleDescription("Name is required.");
    expect(screen.getByLabelText("Quote")).toHaveAccessibleDescription("Quote is required.");
    expect(screen.getByLabelText("Role / company")).toHaveAccessibleDescription("Too long.");
  });

  it("shows progress while saving", async () => {
    const pending = deferred<FormState<TestimonialField>>();
    vi.mocked(saveTestimonial).mockReturnValue(pending.promise);
    const { user } = renderUi(<TestimonialForm />);

    await user.click(screen.getByRole("button", { name: "Add testimonial" }));

    expect(await screen.findByRole("button", { name: "Saving…" })).toBeDisabled();
    pending.resolve({ status: "idle" });
    expect(await screen.findByRole("button", { name: "Add testimonial" })).toBeEnabled();
  });
});
