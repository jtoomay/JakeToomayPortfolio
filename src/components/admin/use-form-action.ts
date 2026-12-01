"use client";

import { startTransition, useActionState, type FormEvent } from "react";

/**
 * useActionState, dispatched from onSubmit instead of the form's action prop.
 * React resets uncontrolled fields after an action prop completes, which would
 * wipe what the admin typed whenever validation fails.
 */
export function useFormAction<State>(
  action: (state: Awaited<State>, formData: FormData) => State | Promise<State>,
  initialState: Awaited<State>,
) {
  const [state, dispatch, isPending] = useActionState(action, initialState);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => dispatch(formData));
  }

  return { state, onSubmit, isPending };
}
