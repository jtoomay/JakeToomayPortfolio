import type { Metadata } from "next";
import { Suspense } from "react";
import { CtaBand } from "@/components/marketing/cta-band";
import { ProjectGrid } from "@/components/marketing/project-grid";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionLabel } from "@/components/ui/section";
import { getPublishedProjects } from "@/lib/queries/projects";
import { contactHref, workEmpty } from "@/lib/site";

export const metadata: Metadata = {
  title: "Work",
  description:
    "Websites, apps, and custom software built by Toomay Application Development for small businesses in Kansas City and beyond.",
};

export default function WorkPage() {
  return (
    <>
      <section aria-labelledby="work-title" className="pt-12 pb-16 sm:pt-20 sm:pb-24">
        <Container>
          <SectionLabel text="// The work" />
          <h1
            id="work-title"
            className="mt-4 max-w-3xl font-display text-4xl leading-[1.02] font-black tracking-tight text-balance sm:text-6xl"
          >
            Built for businesses that needed it to work.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
            Every project here was planned, designed, built, and launched by one developer, with the owner in
            the loop every week.
          </p>

          <div className="mt-12 sm:mt-16">
            <Suspense fallback={<ProjectGridSkeleton />}>
              <PublishedProjects />
            </Suspense>
          </div>
        </Container>
      </section>

      <CtaBand
        title="Your project could be next."
        description="Tell me what you need. The first conversation is free, and you'll know the price before anything starts."
      />
    </>
  );
}

async function PublishedProjects() {
  const projects = await getPublishedProjects();
  if (projects.length > 0) return <ProjectGrid projects={projects} />;

  return (
    <div className="flex flex-col items-start gap-6 rounded-xl border border-dashed border-border bg-surface p-8 sm:p-12">
      <p className="max-w-xl font-display text-2xl leading-tight font-extrabold tracking-tight">
        {workEmpty}
      </p>
      <ButtonLink href={contactHref}>Book a free consult</ButtonLink>
    </div>
  );
}

function ProjectGridSkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((key) => (
        <div key={key} className="aspect-[4/5] animate-pulse rounded-xl border border-border bg-surface" />
      ))}
    </div>
  );
}
