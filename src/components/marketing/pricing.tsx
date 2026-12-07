import { ButtonLink } from "@/components/ui/button";
import { CheckIcon } from "@/components/ui/icons";
import { Reveal } from "@/components/ui/reveal";
import { Section } from "@/components/ui/section";
import { SlantTag } from "@/components/ui/slant-tag";
import { contactHrefFor, pricing, supportPolicy, type PricingTier } from "@/lib/site";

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
      <p className="mt-8 text-center font-mono text-sm text-muted">{pricing.note}</p>
      <p className="mt-2 text-center font-mono text-sm text-muted">{supportPolicy.summary}</p>
    </Section>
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
