type FieldValue = string | Blob | boolean | null | undefined;

/**
 * Builds the FormData a browser would post. Checkboxes follow HTML rules:
 * `true` posts "on", `false`/`null`/`undefined` leave the field out.
 */
export function formData(fields: Record<string, FieldValue>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    if (value === true) data.set(name, "on");
    else if (typeof value === "string" || value instanceof Blob) data.set(name, value);
  }
  return data;
}

/** A File of the given type and size, filled with zero bytes. */
export function fakeFile(name: string, type: string, size = 1024) {
  return new File([new Uint8Array(size)], name, { type });
}
