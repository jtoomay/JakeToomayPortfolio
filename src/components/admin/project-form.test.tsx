import { deferred, renderUi } from "@test/render";
import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { saveProject, type ProjectField } from "@/actions/projects";
import type { AdminProject, FormState } from "@/lib/types";
import { ProjectForm } from "./project-form";

vi.mock("@/actions/projects", () => ({ saveProject: vi.fn() }));

const PROJECT: AdminProject = {
  id: "7b0c7f8e-2a7c-4c39-9a51-3f1c1f3d2a10",
  slug: "bakery-app",
  title: "Bakery App",
  summary: "Order-ahead for a bakery.",
  description: "Full case study.",
  tags: ["Web app", "Ordering"],
  imageUrl: null,
  liveUrl: "https://bakery.example",
  featured: true,
  published: false,
};

const submittedData = () => vi.mocked(saveProject).mock.calls[0][1];

describe("creating", () => {
  it("starts empty and submits without an id", async () => {
    vi.mocked(saveProject).mockResolvedValue({ status: "idle" });
    const { user, container } = renderUi(<ProjectForm />);

    expect(container.querySelector('input[name="id"]')).toBeNull();
    expect(screen.getByLabelText("Title")).toHaveValue("");
    expect(screen.getByLabelText("Live URL")).toHaveValue("");

    await user.type(screen.getByLabelText("Title"), "New project");
    await user.click(screen.getByLabelText("Published (visible on the site)"));
    await user.click(screen.getByRole("button", { name: "Create project" }));

    await waitFor(() => expect(saveProject).toHaveBeenCalled());
    expect(submittedData().get("id")).toBeNull();
    expect(submittedData().get("title")).toBe("New project");
    expect(submittedData().get("published")).toBe("on");
    expect(submittedData().get("featured")).toBeNull();
  });
});

describe("editing", () => {
  it("prefills every field from the project", () => {
    renderUi(<ProjectForm project={PROJECT} />);

    expect(screen.getByLabelText("Title")).toHaveValue("Bakery App");
    expect(screen.getByLabelText("Slug")).toHaveValue("bakery-app");
    expect(screen.getByLabelText("Summary")).toHaveValue("Order-ahead for a bakery.");
    expect(screen.getByLabelText("Description")).toHaveValue("Full case study.");
    expect(screen.getByLabelText("Tags")).toHaveValue("Web app, Ordering");
    expect(screen.getByLabelText("Live URL")).toHaveValue("https://bakery.example");
    expect(screen.getByLabelText("Published (visible on the site)")).not.toBeChecked();
    expect(screen.getByLabelText("Featured on the homepage")).toBeChecked();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeInTheDocument();
  });

  it("submits the project id", async () => {
    vi.mocked(saveProject).mockResolvedValue({ status: "idle" });
    const { user } = renderUi(<ProjectForm project={{ ...PROJECT, liveUrl: null }} />);

    expect(screen.getByLabelText("Live URL")).toHaveValue("");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(saveProject).toHaveBeenCalled());
    expect(submittedData().get("id")).toBe(PROJECT.id);
  });
});

describe("feedback", () => {
  it("shows the error banner and field errors, keeping the input", async () => {
    vi.mocked(saveProject).mockResolvedValue({
      status: "error",
      message: "Please fix the highlighted fields.",
      errors: { slug: "Another project already uses this slug.", image: "Images must be 5 MB or smaller." },
    });
    const { user } = renderUi(<ProjectForm />);

    await user.type(screen.getByLabelText("Slug"), "taken");
    await user.click(screen.getByRole("button", { name: "Create project" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Please fix the highlighted fields.");
    const slug = screen.getByLabelText("Slug");
    expect(slug).toHaveValue("taken");
    expect(slug).toHaveAccessibleDescription("Another project already uses this slug.");
    expect(screen.getByLabelText("Image")).toHaveAccessibleDescription("Images must be 5 MB or smaller.");
    expect(screen.queryByText(/Leave blank to build it from the title/)).not.toBeInTheDocument();
  });

  it("shows progress while saving", async () => {
    const pending = deferred<FormState<ProjectField>>();
    vi.mocked(saveProject).mockReturnValue(pending.promise);
    const { user } = renderUi(<ProjectForm />);

    await user.click(screen.getByRole("button", { name: "Create project" }));

    expect(await screen.findByRole("button", { name: "Saving…" })).toBeDisabled();
    pending.resolve({ status: "idle" });
    expect(await screen.findByRole("button", { name: "Create project" })).toBeEnabled();
  });
});
