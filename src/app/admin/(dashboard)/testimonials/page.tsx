import type { Metadata } from "next";
import { Suspense } from "react";
import { deleteTestimonial, moveTestimonial, setTestimonialPublished } from "@/actions/testimonials";
import { ActionButton, MoveButtons } from "@/components/admin/action-button";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { PageHeader } from "@/components/admin/page-header";
import { ListSkeleton } from "@/components/admin/skeleton";
import { buttonClass, cardClass } from "@/components/admin/styles";
import { Tag } from "@/components/admin/tag";
import { TestimonialForm } from "@/components/admin/testimonial-form";
import { listTestimonials } from "@/lib/queries/admin";
import type { AdminTestimonial } from "@/lib/types";

export const metadata: Metadata = { title: "Testimonials" };

export default function TestimonialsPage() {
  return (
    <>
      <PageHeader
        title="Testimonials"
        description="The homepage section stays hidden until at least one is published."
      />
      <Suspense fallback={<ListSkeleton />}>
        <Testimonials />
      </Suspense>
    </>
  );
}

async function Testimonials() {
  const testimonials = await listTestimonials();

  return (
    <div className="space-y-6">
      <details className={cardClass} open={testimonials.length === 0}>
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold">
          Add a testimonial
        </summary>
        <div className="mt-4">
          {/* New testimonials are appended, so the last id changes after each add and the form remounts empty. */}
          <TestimonialForm key={testimonials.at(-1)?.id ?? "empty"} />
        </div>
      </details>

      {testimonials.length > 0 && (
        <ol className="space-y-3">
          {testimonials.map((testimonial, index) => (
            <li key={testimonial.id}>
              <TestimonialCard
                testimonial={testimonial}
                isFirst={index === 0}
                isLast={index === testimonials.length - 1}
              />
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function TestimonialCard({
  testimonial,
  isFirst,
  isLast,
}: {
  testimonial: AdminTestimonial;
  isFirst: boolean;
  isLast: boolean;
}) {
  return (
    <article className={cardClass}>
      <blockquote className="leading-relaxed">“{testimonial.quote}”</blockquote>
      <p className="mt-3 text-sm">
        <span className="font-semibold">{testimonial.name}</span>
        {testimonial.role && <span className="text-muted"> · {testimonial.role}</span>}
      </p>
      <div className="mt-3">
        {testimonial.published ? <Tag tone="accent">Published</Tag> : <Tag>Draft</Tag>}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <MoveButtons
          moveUp={moveTestimonial.bind(null, testimonial.id, "up")}
          moveDown={moveTestimonial.bind(null, testimonial.id, "down")}
          isFirst={isFirst}
          isLast={isLast}
          itemName={`testimonial from ${testimonial.name}`}
        />
        <ActionButton action={setTestimonialPublished.bind(null, testimonial.id, !testimonial.published)}>
          {testimonial.published ? "Unpublish" : "Publish"}
        </ActionButton>
      </div>

      <details className="mt-4 border-t border-border pt-2">
        <summary className={`${buttonClass("secondary")} cursor-pointer list-none`}>Edit</summary>
        <div className="mt-4 space-y-6">
          <TestimonialForm testimonial={testimonial} />
          <ConfirmButton
            action={deleteTestimonial.bind(null, testimonial.id)}
            label="Delete testimonial"
            prompt="Delete this testimonial for good?"
          />
        </div>
      </details>
    </article>
  );
}
