import { Reveal } from "@/components/ui/reveal";
import { Section } from "@/components/ui/section";
import { process } from "@/lib/site";

export function Process() {
  return (
    <Section
      id="process"
      label="// 03 Process"
      title="From first call to launch, in four steps."
      intro="You always know what's happening, what it costs, and what comes next."
    >
      <ol className="grid gap-10 lg:grid-cols-4 lg:gap-8">
        {process.map((step, index) => (
          <li
            key={step.title}
            className="relative pl-16 before:absolute before:top-14 before:-bottom-8 before:left-5 before:w-px before:bg-border last:before:hidden lg:pl-0 lg:before:hidden"
          >
            <Reveal delay={index * 0.1}>
              <span
                aria-hidden="true"
                className="outlined-numeral absolute top-0 left-0 font-display text-4xl leading-none font-black lg:static lg:block lg:text-7xl"
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <div aria-hidden="true" className="mt-6 hidden items-center gap-2 lg:flex">
                <span className="ticks h-2.5 w-8" />
                <span className="h-px flex-1 bg-border" />
              </div>
              <h3 className="font-display text-lg font-extrabold tracking-tight lg:mt-5">{step.title}</h3>
              <p className="mt-2 leading-relaxed text-muted">{step.description}</p>
            </Reveal>
          </li>
        ))}
      </ol>
    </Section>
  );
}
