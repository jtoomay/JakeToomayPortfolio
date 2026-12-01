import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { ArrowRightIcon } from "@/components/ui/icons";
import { Reveal } from "@/components/ui/reveal";
import { contactHref, hero } from "@/lib/site";

/** Closing call to action used at the bottom of inner pages. */
export function CtaBand({ title, description }: { title: string; description: string }) {
  return (
    <section aria-labelledby="cta-title" className="py-16 sm:py-24">
      <Container>
        <Reveal>
          <div className="relative isolate overflow-hidden rounded-2xl bg-brand px-6 py-12 text-brand-foreground sm:px-12 sm:py-16">
            <div aria-hidden="true" className="bg-signal absolute inset-0 -z-10 text-white/[0.08]" />
            <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <h2
                  id="cta-title"
                  className="font-display text-3xl leading-[1.05] font-black tracking-tight text-balance sm:text-4xl"
                >
                  {title}
                </h2>
                <p className="mt-3 text-lg text-white/80">{description}</p>
              </div>
              <ButtonLink href={contactHref} variant="inverse" size="lg">
                {hero.primaryCta}
                <ArrowRightIcon className="size-5" />
              </ButtonLink>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
