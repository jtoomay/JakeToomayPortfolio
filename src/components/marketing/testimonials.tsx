import { Reveal } from "@/components/ui/reveal";
import { Section } from "@/components/ui/section";
import { getPublishedTestimonials } from "@/lib/queries/testimonials";

/** Client testimonials. Renders nothing until at least one is published. */
export async function Testimonials() {
  const testimonials = await getPublishedTestimonials();
  if (testimonials.length === 0) return null;

  return (
    <Section id="testimonials" label="// Kind words" title="What clients say.">
      <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {testimonials.map((testimonial, index) => (
          <li key={testimonial.id}>
            <Reveal delay={(index % 3) * 0.08} className="h-full">
              <figure className="relative flex h-full flex-col rounded-xl border border-border bg-surface p-6 sm:p-8">
                <span
                  aria-hidden="true"
                  className="font-display text-6xl leading-none font-black text-accent"
                >
                  &ldquo;
                </span>
                <blockquote className="mt-2 flex-1 text-lg leading-relaxed">{testimonial.quote}</blockquote>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-dashed border-border pt-5">
                  <span aria-hidden="true" className="h-3 w-6 shrink-0 -skew-x-8 bg-brand" />
                  <span>
                    <span className="block font-semibold">{testimonial.name}</span>
                    {testimonial.role ? (
                      <span className="block text-sm text-muted">{testimonial.role}</span>
                    ) : null}
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          </li>
        ))}
      </ul>
    </Section>
  );
}
