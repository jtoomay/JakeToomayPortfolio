import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { MotionProvider } from "@/components/ui/motion-provider";

export type User = ReturnType<typeof userEvent.setup>;

/** Renders inside the app's motion provider and returns a user-event session. */
export function renderUi(ui: ReactElement) {
  return { user: userEvent.setup(), ...render(ui, { wrapper: MotionProvider }) };
}

/** A promise you resolve by hand, for asserting on pending UI. */
export function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
