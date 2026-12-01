import { fakeFile } from "@test/form-data";
import { renderUi } from "@test/render";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ImageInput } from "./image-input";

const CURRENT = "http://supabase.test/storage/v1/object/public/project-images/projects/old.png";

const preview = () => screen.queryByRole("img", { name: "Project image preview" });
const removeCheckbox = () => screen.queryByRole("checkbox", { name: "Remove the current image" });

function renderInput(currentUrl: string | null = null, error?: string) {
  const result = renderUi(<ImageInput currentUrl={currentUrl} error={error} />);
  return { ...result, input: screen.getByLabelText("Image") as HTMLInputElement };
}

describe("ImageInput", () => {
  it("shows no preview or remove option without an image", () => {
    renderInput();

    expect(preview()).not.toBeInTheDocument();
    expect(removeCheckbox()).not.toBeInTheDocument();
    expect(screen.getByText(/PNG, JPEG, WebP or AVIF/)).toBeInTheDocument();
  });

  it("shows the current image with an option to remove it", () => {
    renderInput(CURRENT);

    expect(preview()).toHaveAttribute("src", CURRENT);
    expect(removeCheckbox()).not.toBeChecked();
  });

  it("previews a chosen file and hides the remove option", async () => {
    const { user, input } = renderInput(CURRENT);

    await user.upload(input, fakeFile("new.png", "image/png"));

    expect(URL.createObjectURL).toHaveBeenCalledWith(input.files![0]);
    expect(preview()?.getAttribute("src")).toMatch(/^blob:/);
    expect(removeCheckbox()).not.toBeInTheDocument();
  });

  it("revokes the previous preview when the file changes or the input unmounts", async () => {
    const { user, input, unmount } = renderInput();

    await user.upload(input, fakeFile("one.png", "image/png"));
    const first = preview()!.getAttribute("src");
    await user.upload(input, fakeFile("two.png", "image/png"));
    const second = preview()!.getAttribute("src");

    expect(URL.revokeObjectURL).toHaveBeenCalledWith(first);
    expect(URL.revokeObjectURL).not.toHaveBeenCalledWith(second);

    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(second);
  });

  it("falls back to the current image when the selection is cleared", async () => {
    const { user, input } = renderInput(CURRENT);

    await user.upload(input, fakeFile("new.png", "image/png"));
    await user.upload(input, []);

    expect(preview()).toHaveAttribute("src", CURRENT);
    expect(removeCheckbox()).toBeInTheDocument();
  });

  it("shows an error tied to the input instead of the hint", () => {
    const { input } = renderInput(null, "Images must be 5 MB or smaller.");

    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Images must be 5 MB or smaller.");
    expect(screen.queryByText(/PNG, JPEG, WebP or AVIF/)).not.toBeInTheDocument();
  });
});
