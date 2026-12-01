import { Container } from "@/components/ui/container";
import { Reveal } from "@/components/ui/reveal";
import { TypeOnLabel } from "@/components/ui/type-on-label";

/** Slanted ticks + typed mono label, e.g. "//// // 01 Process". `inverse` is for crimson bands. */
export function SectionLabel({ text, inverse = false }: { text: string; inverse?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className={`ticks h-3 w-10 shrink-0 ${inverse ? "[--brand:rgb(255_255_255/0.75)]" : ""}`}
      />
      <TypeOnLabel text={text} className={inverse ? "text-white/85" : "text-accent"} />
    </div>
  );
}

export function SectionHeading({
  id,
  label,
  title,
  intro,
  className = "",
}: {
  id: string;
  label: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`max-w-2xl ${className}`}>
      <SectionLabel text={label} />
      <Reveal>
        <h2
          id={id}
          className="mt-4 font-display text-3xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-4xl lg:text-5xl"
        >
          {title}
        </h2>
        {intro ? <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">{intro}</p> : null}
      </Reveal>
    </div>
  );
}

/** Standard page section: anchor id, vertical rhythm, container, and labelled heading. */
export function Section({
  id,
  label,
  title,
  intro,
  className = "",
  children,
}: {
  id: string;
  label: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const headingId = `${id}-title`;

  return (
    <section id={id} aria-labelledby={headingId} className={`py-20 sm:py-24 lg:py-32 ${className}`}>
      <Container>
        <SectionHeading id={headingId} label={label} title={title} intro={intro} />
        <div className="mt-10 sm:mt-14">{children}</div>
      </Container>
    </section>
  );
}
