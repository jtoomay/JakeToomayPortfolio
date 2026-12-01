import Link from "next/link";
import {
  ArrowRightIcon,
  CalendarIcon,
  CheckIcon,
  DesktopIcon,
  IntegrationIcon,
  MobileIcon,
  OrderingIcon,
  SparkIcon,
  StoreIcon,
  WebAppIcon,
  WebsiteIcon,
} from "@/components/ui/icons";
import { Reveal } from "@/components/ui/reveal";
import { Section } from "@/components/ui/section";
import { contactHrefFor, services, servicesStandout, type ServiceIcon } from "@/lib/site";

const icons: Record<ServiceIcon, (props: { className?: string }) => React.ReactNode> = {
  website: WebsiteIcon,
  mobile: MobileIcon,
  webapp: WebAppIcon,
  desktop: DesktopIcon,
  calendar: CalendarIcon,
  ordering: OrderingIcon,
  store: StoreIcon,
  integration: IntegrationIcon,
};

export function Services() {
  return (
    <Section
      id="services"
      label="// 01 Services"
      title="Whatever your business runs on, I can build it."
      intro="From a first website to the custom system your whole operation depends on. Every project is designed, built, and supported by the same person."
    >
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((service, index) => {
          const Icon = icons[service.icon];
          return (
            <li key={service.title}>
              <Reveal delay={(index % 3) * 0.06} className="h-full">
                <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface p-6 transition-[border-color,translate] duration-300 hover:-translate-y-1 hover:border-accent/50">
                  <span
                    aria-hidden="true"
                    className="absolute top-0 right-6 h-1 w-12 origin-left -skew-x-8 scale-x-0 bg-brand transition-transform duration-300 group-hover:scale-x-100"
                  />
                  <span className="inline-flex size-11 -skew-x-8 items-center justify-center rounded-md bg-brand/10 text-accent dark:bg-accent/10">
                    <Icon className="size-5 skew-x-8" />
                  </span>
                  <h3 className="mt-5 font-display text-lg font-extrabold tracking-tight">{service.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{service.description}</p>
                  <p className="mt-auto flex items-start gap-2 pt-5 font-mono text-xs leading-relaxed text-text">
                    <CheckIcon className="mt-px size-4 shrink-0 text-accent" />
                    <span>
                      <span className="sr-only">What you get: </span>
                      {service.youGet}
                    </span>
                  </p>
                </article>
              </Reveal>
            </li>
          );
        })}

        <li>
          <Reveal delay={0.12} className="h-full">
            <StandoutCard />
          </Reveal>
        </li>
      </ul>
    </Section>
  );
}

function StandoutCard() {
  return (
    <article className="group relative isolate flex h-full flex-col overflow-hidden rounded-xl bg-brand p-6 text-brand-foreground">
      <div aria-hidden="true" className="bg-signal absolute inset-0 -z-10 text-white/10" />
      <span className="inline-flex size-11 -skew-x-8 items-center justify-center rounded-md bg-white/15">
        <SparkIcon className="size-5 skew-x-8" />
      </span>
      <h3 className="mt-5 font-display text-lg font-extrabold tracking-tight">{servicesStandout.title}</h3>
      <p className="mt-2 font-display text-2xl leading-tight font-black tracking-tight">
        {servicesStandout.description}
      </p>
      <Link
        href={contactHrefFor("other")}
        className="mt-auto inline-flex min-h-11 items-center gap-2 pt-5 font-semibold underline-offset-4 after:absolute after:inset-0 hover:underline focus-visible:outline-white"
      >
        {servicesStandout.cta}
        <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1" />
      </Link>
    </article>
  );
}
