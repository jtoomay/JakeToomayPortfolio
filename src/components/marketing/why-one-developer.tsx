import { CountUp } from "@/components/marketing/count-up";
import { Container } from "@/components/ui/container";
import { Reveal } from "@/components/ui/reveal";
import { SectionLabel } from "@/components/ui/section";
import { stats, whyOneDeveloper } from "@/lib/site";

/** Full-bleed crimson band: the case for hiring one developer directly. */
export function WhyOneDeveloper() {
  return (
    <section
      id="why"
      aria-labelledby="why-title"
      className="relative isolate overflow-hidden bg-brand py-20 text-brand-foreground sm:py-24 lg:py-32"
    >
      <div aria-hidden="true" className="bg-signal absolute inset-0 -z-10 text-white/[0.07]" />
      <div
        aria-hidden="true"
        className="absolute -top-1/2 -right-1/4 -z-10 size-[80vmax] rounded-full bg-[radial-gradient(circle,rgb(255_77_109/0.35),transparent_60%)]"
      />

      <Container>
        <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          <div>
            <SectionLabel text={`// 04 ${whyOneDeveloper.title}`} inverse />
            <Reveal>
              <h2
                id="why-title"
                className="mt-4 font-display text-3xl leading-[1.05] font-black tracking-tight text-balance sm:text-4xl lg:text-5xl"
              >
                {whyOneDeveloper.lead}
              </h2>
            </Reveal>
          </div>

          <ul className="flex flex-col gap-8">
            {whyOneDeveloper.points.map((point, index) => (
              <li key={point.title}>
                <Reveal delay={index * 0.08} className="flex gap-5">
                  <span aria-hidden="true" className="mt-2 h-3 w-6 shrink-0 -skew-x-8 bg-white/80" />
                  <div>
                    <h3 className="font-display text-lg font-extrabold tracking-tight">{point.title}</h3>
                    <p className="mt-1.5 leading-relaxed text-white/80">{point.description}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>

        <dl className="mt-16 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-white/20 bg-white/20 lg:mt-20 lg:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col-reverse gap-2 bg-brand p-5 sm:p-6">
              <dt className="text-sm leading-snug text-white/80">{stat.label}</dt>
              <dd className="font-display text-3xl font-black tracking-tight sm:text-5xl">
                <CountUp value={stat.value} prefix={stat.prefix} suffix={stat.suffix} />
              </dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}
