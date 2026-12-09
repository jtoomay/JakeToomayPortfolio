"use client";

import { saveTestimonial, type TestimonialField } from "@/actions/testimonials";
import type { AdminTestimonial, FormState } from "@/lib/types";
import { Checkbox, Field, errorProps } from "./field";
import { FormMessage } from "./form-message";
import { inputClass } from "./styles";
import { SubmitButton } from "./submit-button";
import { useFormAction } from "./use-form-action";

const initialState: FormState<TestimonialField> = { status: "idle" };

/** Inline add/edit form. Field ids are prefixed so several can share a page. */
export function TestimonialForm({ testimonial }: { testimonial?: AdminTestimonial }) {
  const { state, onSubmit, isPending } = useFormAction(saveTestimonial, initialState);
  const errors = state.errors ?? {};
  const prefix = testimonial?.id ?? "new";

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {testimonial && <input type="hidden" name="id" value={testimonial.id} />}
      <FormMessage state={state} />

      <Field label="Quote" htmlFor={`${prefix}-quote`} error={errors.quote}>
        <textarea
          id={`${prefix}-quote`}
          name="quote"
          rows={4}
          required
          maxLength={1000}
          defaultValue={testimonial?.quote}
          className={inputClass}
          {...errorProps(`${prefix}-quote`, errors.quote)}
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Name" htmlFor={`${prefix}-name`} error={errors.name}>
          <input
            id={`${prefix}-name`}
            name="name"
            required
            maxLength={100}
            defaultValue={testimonial?.name}
            className={inputClass}
            {...errorProps(`${prefix}-name`, errors.name)}
          />
        </Field>
        <Field label="Role / company" htmlFor={`${prefix}-role`} error={errors.role}>
          <input
            id={`${prefix}-role`}
            name="role"
            maxLength={120}
            placeholder="Owner, Main Street Bakery"
            defaultValue={testimonial?.role ?? ""}
            className={inputClass}
            {...errorProps(`${prefix}-role`, errors.role)}
          />
        </Field>
      </div>

      <Checkbox
        name="published"
        label="Published (visible on the site)"
        defaultChecked={testimonial?.published}
      />

      <SubmitButton pending={isPending} className="w-full sm:w-auto">
        {isPending ? "Saving…" : testimonial ? "Save changes" : "Add testimonial"}
      </SubmitButton>
    </form>
  );
}
