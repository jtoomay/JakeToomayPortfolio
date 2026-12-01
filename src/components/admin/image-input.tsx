"use client";

import { useEffect, useState } from "react";
import { Checkbox, Field, errorProps } from "./field";
import { inputClass } from "./styles";

type ImageInputProps = {
  currentUrl: string | null;
  error?: string;
};

/** File picker with a live preview of the chosen (or current) project image. */
export function ImageInput({ currentUrl, error }: ImageInputProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Object URLs keep the file in memory until revoked.
  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const shownUrl = previewUrl ?? currentUrl;

  return (
    <Field
      label="Image"
      htmlFor="image"
      hint="PNG, JPEG, WebP or AVIF, up to 5 MB. A 16:10 screenshot works best."
      error={error}
    >
      {shownUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- blob: previews can't go through next/image
        <img
          src={shownUrl}
          alt="Project image preview"
          className="aspect-[16/10] w-full max-w-md rounded-md border border-border object-cover"
        />
      )}
      <input
        id="image"
        name="image"
        type="file"
        accept="image/png,image/jpeg,image/webp,image/avif"
        onChange={(event) => {
          const file = event.target.files?.[0];
          setPreviewUrl(file ? URL.createObjectURL(file) : null);
        }}
        className={`${inputClass} file:mr-3 file:rounded file:border-0 file:bg-surface-2 file:px-3 file:py-1.5 file:text-sm file:text-text`}
        {...errorProps("image", error)}
      />
      {currentUrl && !previewUrl && <Checkbox name="removeImage" label="Remove the current image" />}
    </Field>
  );
}
