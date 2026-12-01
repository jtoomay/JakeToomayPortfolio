"use client";

import { signIn, type LoginField } from "@/actions/auth";
import type { FormState } from "@/lib/types";
import { Field, errorProps } from "./field";
import { FormMessage } from "./form-message";
import { inputClass } from "./styles";
import { SubmitButton } from "./submit-button";
import { useFormAction } from "./use-form-action";

const initialState: FormState<LoginField> = { status: "idle" };

export function LoginForm() {
  const { state, onSubmit, isPending } = useFormAction(signIn, initialState);
  const errors = state.errors ?? {};

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <Field label="Email" htmlFor="email" error={errors.email}>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          className={inputClass}
          {...errorProps("email", errors.email)}
        />
      </Field>
      <Field label="Password" htmlFor="password" error={errors.password}>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
          {...errorProps("password", errors.password)}
        />
      </Field>
      <SubmitButton pending={isPending} className="w-full">
        {isPending ? "Signing in…" : "Sign in"}
      </SubmitButton>
    </form>
  );
}
