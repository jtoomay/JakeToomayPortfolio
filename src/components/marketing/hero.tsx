import { Magnetic } from "@/components/marketing/magnetic";
import { SignalGrid } from "@/components/signal-grid";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { ArrowRightIcon } from "@/components/ui/icons";
import { SlantTag } from "@/components/ui/slant-tag";
import { contactHref, hero, pricing, process } from "@/lib/site";

/**
 * The headline is plain server-rendered text with no entrance animation,
 * so it paints immediately as the page's largest element.
 */
export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      // Pull up under the transparent sticky nav so the background runs edge to edge.
      className="relative isolate -mt-16 overflow-hidden pt-16 lg:-mt-20 lg:pt-20"
    >
      <SignalGrid />

      <Container className="grid items-center gap-12 pt-10 pb-16 sm:pt-16 sm:pb-24 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-16 lg:pt-24 lg:pb-32">
        <div>
          <p className="inline-flex items-center gap-2.5 font-mono text-xs tracking-wide text-muted uppercase">
            <span aria-hidden="true" className="relative flex size-2">
              <span className="absolute size-full animate-ping rounded-full bg-glow opacity-70" />
              <span className="relative size-2 rounded-full bg-glow" />
            </span>
            {hero.eyebrow}
          </p>

          <h1
            id="hero-title"
            className="mt-5 font-display text-[2.55rem] leading-[1.02] font-black tracking-tight text-balance sm:text-6xl lg:text-7xl"
          >
            {hero.headline}{" "}
            <span className="bg-[linear-gradient(transparent_72%,color-mix(in_srgb,var(--glow)_28%,transparent)_72%_94%,transparent_94%)] box-decoration-clone text-accent">
              {hero.highlight}
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">{hero.subhead}</p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Magnetic className="w-full sm:w-auto">
              <ButtonLink href={contactHref} size="lg" className="w-full">
                {hero.primaryCta}
                <ArrowRightIcon className="size-5" />
              </ButtonLink>
            </Magnetic>
            <ButtonLink href="/work" variant="secondary" size="lg">
              {hero.secondaryCta}
            </ButtonLink>
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs text-muted sm:text-sm">
            {hero.facts.map((fact, index) => (
              <li key={fact} className="flex items-center gap-3">
                {index > 0 ? (
                  <span aria-hidden="true" className="text-accent">
                    ·
                  </span>
                ) : null}
                {fact}
              </li>
            ))}
          </ul>
        </div>

        <HeroTicket />
      </Container>
    </section>
  );
}

/** A tilted "arcade ticket" summarizing how a project starts. Desktop only. */
function HeroTicket() {
  const website = pricing.tiers[0];

  return (
    <aside
      aria-label="How a project starts"
      className="hidden -rotate-2 rounded-xl border border-border bg-surface/90 p-6 shadow-[0_40px_80px_-40px_rgb(136_8_48/0.55)] transition-transform duration-500 hover:rotate-0 lg:block"
    >
      <div className="flex items-center justify-between">
        <p className="font-mono text-xs tracking-wider text-muted uppercase">{"// How it starts"}</p>
        <SlantTag tone="brand">No. 001</SlantTag>
      </div>

      <ol className="mt-6 flex flex-col gap-3.5">
        {process.map((step, index) => (
          <li key={step.title} className="flex items-baseline gap-3">
            <span className="font-mono text-xs text-accent">{String(index + 1).padStart(2, "0")}</span>
            <span className="font-medium">{step.title}</span>
          </li>
        ))}
      </ol>

      <hr className="my-6 border-t border-dashed border-border" />

      <dl className="flex flex-col gap-2 font-mono text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Consultation</dt>
          <dd>$0</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Websites from</dt>
          <dd className="font-semibold text-accent">{website.price}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">First reply</dt>
          <dd>≤ 1 business day</dd>
        </div>
      </dl>
    </aside>
  );
}
