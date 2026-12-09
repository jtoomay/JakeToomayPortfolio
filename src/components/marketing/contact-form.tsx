"use client";

import { Suspense, startTransition, useActionState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { submitContact } from "@/actions/contact";
import { useHideMobileCtaWhileVisible } from "@/components/marketing/mobile-cta-bar";
import { buttonStyles } from "@/components/ui/button";
import { Field, Select, controlStyles, invalidProps } from "@/components/ui/field";
import { ArrowRightIcon, CheckIcon } from "@/components/ui/icons";
import { BUDGET_RANGES, PROJECT_TYPES } from "@/lib/contact-options";
import { contact } from "@/lib/site";
import type { ContactState } from "@/lib/types";

const initialState: ContactState = { status: "idle" };
const PROJECT_TYPE_ID = "contact-project-type";

export function ContactForm() {
  const [state, formAction, isPending] = useActionState(submitContact, initialState);
  const containerRef = useRef<HTMLDivElement>(null);
  const startedAtRef = useRef<HTMLInputElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const errors = state.errors ?? {};

  useHideMobileCtaWhileVisible(containerRef);

  // Lets the server reject bots that submit faster than a person could type.
  useEffect(() => {
    if (startedAtRef.current) startedAtRef.current.value = String(Date.now());
  }, []);

  useEffect(() => {
    if (state.status === "success") successRef.current?.focus();
  }, [state.status]);

  // Submitting through a transition (instead of the bare `action`) keeps what the
  // visitor typed when the server returns validation errors. `action` remains as
  // the no-JavaScript fallback.
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <div ref={containerRef} className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-8">
      {state.status === "success" ? (
        <div
          ref={successRef}
          tabIndex={-1}
          role="status"
          className="flex flex-col items-start gap-4 py-6 outline-none"
        >
          <span className="inline-flex size-12 -skew-x-8 items-center justify-center rounded-md bg-brand text-brand-foreground">
            <CheckIcon className="size-6 skew-x-8" />
          </span>
          <p className="font-display text-2xl font-black tracking-tight">Message sent.</p>
          <p className="text-lg leading-relaxed text-muted">{contact.success}</p>
        </div>
      ) : (
        <form action={formAction} onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="contact-name" label="Name" error={errors.name}>
              <input
                id="contact-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                className={`${controlStyles} h-12`}
                {...invalidProps("contact-name", errors.name)}
              />
            </Field>
            <Field id="contact-email" label="Email" error={errors.email}>
              <input
                id="contact-email"
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                required
                className={`${controlStyles} h-12`}
                {...invalidProps("contact-email", errors.email)}
              />
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field id={PROJECT_TYPE_ID} label="What do you need?" error={errors.projectType}>
              <Suspense fallback={<ProjectTypeSelect defaultValue="" error={errors.projectType} />}>
                <ProjectTypeFromUrl error={errors.projectType} />
              </Suspense>
            </Field>
            <Field id="contact-budget" label="Budget" optional error={errors.budget}>
              <Select
                id="contact-budget"
                name="budget"
                defaultValue=""
                options={BUDGET_RANGES}
                placeholder="Choose a range"
                {...invalidProps("contact-budget", errors.budget)}
              />
            </Field>
          </div>

          <Field id="contact-message" label="Tell me about the project" error={errors.message}>
            <textarea
              id="contact-message"
              name="message"
              rows={5}
              required
              placeholder="What does your business do, and what would you like built?"
              className={`${controlStyles} min-h-36 py-3 leading-relaxed`}
              {...invalidProps("contact-message", errors.message)}
            />
          </Field>

          {/* Spam protection: a field people never see, plus the time the form loaded. */}
          <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
            <label htmlFor="contact-website">Website</label>
            <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>
          <input ref={startedAtRef} type="hidden" name="startedAt" defaultValue="" />

          {state.status === "error" && state.message ? (
            <p role="alert" className="rounded-md border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
              {state.message}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={isPending}
            className={buttonStyles({ size: "lg", className: "w-full sm:w-auto sm:self-start" })}
          >
            {isPending ? "Sending…" : "Send message"}
            {isPending ? null : <ArrowRightIcon className="size-5" />}
          </button>
          <p className="text-sm text-muted">No spam, no sales funnel. Just a reply from Jake.</p>
        </form>
      )}
    </div>
  );
}

function ProjectTypeSelect({ defaultValue, error }: { defaultValue: string; error?: string }) {
  return (
    <Select
      id={PROJECT_TYPE_ID}
      name="projectType"
      required
      defaultValue={defaultValue}
      options={PROJECT_TYPES}
      placeholder="Choose one"
      {...invalidProps(PROJECT_TYPE_ID, error)}
    />
  );
}

/** Preselects the project type from `?type=` (set by pricing and service CTAs). */
function ProjectTypeFromUrl({ error }: { error?: string }) {
  const type = useSearchParams().get("type");
  const preset = PROJECT_TYPES.find((option) => option.value === type)?.value ?? "";
  return <ProjectTypeSelect key={preset} defaultValue={preset} error={error} />;
}
