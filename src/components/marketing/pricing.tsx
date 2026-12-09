import { ButtonLink } from "@/components/ui/button";
import { CheckIcon } from "@/components/ui/icons";
import { Reveal } from "@/components/ui/reveal";
import { Section } from "@/components/ui/section";
import { SlantTag } from "@/components/ui/slant-tag";
import { carePlan, contactHref, contactHrefFor, pricing, supportPolicy, type PricingTier } from "@/lib/site";

export function Pricing() {
  return (
    <Section
      id="pricing"
      label="// 02 Pricing"
      title="Straightforward pricing."
      intro="You get a fixed quote before any work starts. No surprise invoices."
      className="bg-surface-2/60"
    >
      <ul className="grid gap-6 lg:grid-cols-3 lg:items-stretch">
        {pricing.tiers.map((tier, index) => (
          <li key={tier.name}>
            <Reveal delay={index * 0.08} className="h-full">
              <PricingCard tier={tier} />
            </Reveal>
          </li>
        ))}
      </ul>
      <Reveal className="mt-6">
        <CarePlanCard />
      </Reveal>
      <p className="mt-8 text-center font-mono text-sm text-muted">{pricing.note}</p>
      <p className="mt-2 text-center font-mono text-sm text-muted">{supportPolicy.summary}</p>
    </Section>
  );
}

/** Optional monthly plan: hosting plus same-day priority support. Stacks on phones, two columns on desktop. */
function CarePlanCard() {
  return (
    <article
      aria-labelledby="care-plan-title"
      className="grid gap-8 rounded-xl border border-border bg-surface p-6 sm:p-8 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-12"
    >
      <div className="flex flex-col">
        <div className="flex flex-wrap items-center gap-3">
          <h3 id="care-plan-title" className="font-display text-xl font-extrabold tracking-tight">
            {carePlan.name}
          </h3>
          <SlantTag tone="brand">{carePlan.badge}</SlantTag>
        </div>
        <p className="mt-2 leading-relaxed text-muted">{carePlan.tagline}</p>

        <p className="mt-6 flex items-baseline gap-1">
          <span className="font-display text-4xl font-black tracking-tight">{carePlan.price}</span>
          <span className="font-mono text-sm text-muted">{carePlan.period}</span>
        </p>
        <p className="mt-1 font-mono text-xs tracking-wider text-muted uppercase">{carePlan.note}</p>

        <ButtonLink href={contactHref} variant="secondary" className="mt-6 w-full lg:mt-auto">
          {carePlan.cta}
        </ButtonLink>
      </div>

      <div>
        <p className="border-l-4 border-accent pl-4 text-lg leading-relaxed font-semibold">
          {carePlan.promise}
        </p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2" aria-label={`${carePlan.name} includes`}>
          {carePlan.includes.map((item) => (
            <li key={item} className="flex items-start gap-3">
              <CheckIcon className="mt-0.5 size-5 shrink-0 text-accent" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

function PricingCard({ tier }: { tier: PricingTier }) {
  const featured = tier.featured ?? false;

  return (
    <article
      className={`relative flex h-full flex-col rounded-xl border p-6 sm:p-8 ${
        featured
          ? "border-brand bg-surface shadow-[0_30px_70px_-35px_rgb(136_8_48/0.6)] ring-1 ring-brand"
          : "border-border bg-surface"
      }`}
    >
      {featured ? (
        <SlantTag tone="brand" className="absolute -top-3 left-6">
          Best place to start
        </SlantTag>
      ) : null}

      <h3 className="font-display text-xl font-extrabold tracking-tight">{tier.name}</h3>
      <p className="mt-2 leading-relaxed text-muted">{tier.description}</p>

      <div className="mt-6 border-y border-dashed border-border py-5">
        <p className="font-mono text-xs tracking-wider text-muted uppercase">{tier.priceLabel}</p>
        <p className="mt-1 font-display text-4xl font-black tracking-tight">{tier.price}</p>
      </div>

      <ul className="mt-6 flex flex-1 flex-col gap-3" aria-label={`${tier.name} includes`}>
        {tier.includes.map((item) => (
          <li key={item} className="flex items-start gap-3">
            <CheckIcon className="mt-0.5 size-5 shrink-0 text-accent" />
            {item}
          </li>
        ))}
      </ul>

      <ButtonLink
        href={contactHrefFor(tier.projectType)}
        variant={featured ? "primary" : "secondary"}
        className="mt-8 w-full"
      >
        {tier.cta}
      </ButtonLink>
    </article>
  );
}
