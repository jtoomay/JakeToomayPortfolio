import { ContactForm } from "@/components/marketing/contact-form";
import { Container } from "@/components/ui/container";
import { CheckIcon, MailIcon, PinIcon } from "@/components/ui/icons";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section";
import { contact, site } from "@/lib/site";

export function ContactSection() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className="relative isolate overflow-hidden border-t border-border bg-surface-2/60 py-20 sm:py-24 lg:py-32"
    >
      <div
        aria-hidden="true"
        className="bg-signal absolute inset-0 -z-10 text-brand/[0.05] dark:text-glow/[0.06]"
      />

      <Container className="grid gap-12 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
        <div>
          <SectionHeading
            id="contact-title"
            label="// 06 Free consultation"
            title={contact.title}
            intro={contact.intro}
          />

          <Reveal>
            <ul className="mt-8 flex flex-col gap-3">
              {contact.nextSteps.map((step) => (
                <li key={step} className="flex items-center gap-3">
                  <CheckIcon className="size-5 shrink-0 text-accent" />
                  {step}
                </li>
              ))}
            </ul>

            <div className="mt-10 flex flex-col gap-1 border-t border-dashed border-border pt-6">
              <a
                href={`mailto:${site.email}`}
                className="inline-flex min-h-11 items-center gap-3 font-medium hover:text-accent"
              >
                <MailIcon className="size-5 text-accent" />
                {site.email}
              </a>
              <p className="inline-flex min-h-11 items-center gap-3 text-muted">
                <PinIcon className="size-5 text-accent" />
                {site.city}, {site.region} · serving {site.area} and beyond
              </p>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <ContactForm />
        </Reveal>
      </Container>
    </section>
  );
}
