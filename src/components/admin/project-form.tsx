"use client";

import { saveProject, type ProjectField } from "@/actions/projects";
import type { AdminProject, FormState } from "@/lib/types";
import { Checkbox, Field, errorProps } from "./field";
import { FormMessage } from "./form-message";
import { ImageInput } from "./image-input";
import { inputClass } from "./styles";
import { SubmitButton } from "./submit-button";
import { useFormAction } from "./use-form-action";

const initialState: FormState<ProjectField> = { status: "idle" };

/** Create and edit form for projects. Saving redirects back to the list. */
export function ProjectForm({ project }: { project?: AdminProject }) {
  const { state, onSubmit, isPending } = useFormAction(saveProject, initialState);
  const errors = state.errors ?? {};

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      {project && <input type="hidden" name="id" value={project.id} />}
      <FormMessage state={state} />

      <Field label="Title" htmlFor="title" error={errors.title}>
        <input
          id="title"
          name="title"
          required
          maxLength={120}
          defaultValue={project?.title}
          className={inputClass}
          {...errorProps("title", errors.title)}
        />
      </Field>

      <Field
        label="Slug"
        htmlFor="slug"
        hint="The URL: /work/your-slug. Leave blank to build it from the title."
        error={errors.slug}
      >
        <input
          id="slug"
          name="slug"
          maxLength={80}
          defaultValue={project?.slug}
          autoCapitalize="none"
          spellCheck={false}
          className={`${inputClass} font-mono`}
          {...errorProps("slug", errors.slug)}
        />
      </Field>

      <Field
        label="Summary"
        htmlFor="summary"
        hint="One or two sentences for cards. Lead with the result."
        error={errors.summary}
      >
        <textarea
          id="summary"
          name="summary"
          rows={2}
          maxLength={300}
          defaultValue={project?.summary}
          className={inputClass}
          {...errorProps("summary", errors.summary)}
        />
      </Field>

      <Field label="Description" htmlFor="description" error={errors.description}>
        <textarea
          id="description"
          name="description"
          rows={8}
          maxLength={10000}
          defaultValue={project?.description}
          className={inputClass}
          {...errorProps("description", errors.description)}
        />
      </Field>

      <Field
        label="Tags"
        htmlFor="tags"
        hint="Comma separated, e.g. Web app, Booking, Stripe"
        error={errors.tags}
      >
        <input
          id="tags"
          name="tags"
          defaultValue={project?.tags.join(", ")}
          className={inputClass}
          {...errorProps("tags", errors.tags)}
        />
      </Field>

      <Field
        label="Live URL"
        htmlFor="liveUrl"
        hint="Optional link to the live site or app."
        error={errors.liveUrl}
      >
        <input
          id="liveUrl"
          name="liveUrl"
          type="url"
          inputMode="url"
          placeholder="https://"
          defaultValue={project?.liveUrl ?? ""}
          className={inputClass}
          {...errorProps("liveUrl", errors.liveUrl)}
        />
      </Field>

      <ImageInput currentUrl={project?.imageUrl ?? null} error={errors.image} />

      <fieldset className="space-y-1">
        <legend className="sr-only">Visibility</legend>
        <Checkbox
          name="published"
          label="Published (visible on the site)"
          defaultChecked={project?.published}
        />
        <Checkbox name="featured" label="Featured on the homepage" defaultChecked={project?.featured} />
      </fieldset>

      <SubmitButton pending={isPending} className="w-full sm:w-auto">
        {isPending ? "Saving…" : project ? "Save changes" : "Create project"}
      </SubmitButton>
    </form>
  );
}
