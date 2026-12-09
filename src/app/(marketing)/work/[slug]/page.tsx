import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CtaBand } from "@/components/marketing/cta-band";
import { ProjectImage } from "@/components/marketing/project-image";
import { buttonStyles } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { ArrowLeftIcon, ExternalIcon } from "@/components/ui/icons";
import { SlantTag } from "@/components/ui/slant-tag";
import { getProjectBySlug } from "@/lib/queries/projects";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) return { title: "Project not found" };

  return {
    title: project.title,
    description: project.summary,
    openGraph: {
      title: project.title,
      description: project.summary,
      images: project.imageUrl ? [project.imageUrl] : undefined,
    },
  };
}

// Slugs come from the database, so the param is read inside Suspense: the nav,
// footer, and skeleton prerender as a static shell and the project streams in.
export default function ProjectPage({ params }: Props) {
  return (
    <>
      <Suspense fallback={<ProjectSkeleton />}>
        <ProjectDetail params={params} />
      </Suspense>
      <CtaBand
        title="Want something like this for your business?"
        description="Book a free consultation. You'll get a plan and a fixed quote before any work starts."
      />
    </>
  );
}

async function ProjectDetail({ params }: Props) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) notFound();

  const paragraphs = project.description
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <article className="pt-8 pb-8 sm:pt-12">
      <Container>
        <Link
          href="/work"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted hover:text-accent"
        >
          <ArrowLeftIcon className="size-4" />
          All work
        </Link>

        <header className="mt-6 max-w-3xl">
          {project.tags.length > 0 ? (
            <ul aria-label="Tags" className="flex flex-wrap gap-2">
              {project.tags.map((tag) => (
                <li key={tag}>
                  <SlantTag>{tag}</SlantTag>
                </li>
              ))}
            </ul>
          ) : null}
          <h1 className="mt-5 font-display text-4xl leading-[1.02] font-black tracking-tight text-balance sm:text-6xl">
            {project.title}
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-muted sm:text-xl">{project.summary}</p>
        </header>

        <div className="relative mt-10 aspect-[16/10] overflow-hidden rounded-2xl border border-border sm:aspect-[16/9]">
          <ProjectImage
            project={project}
            alt={project.title}
            sizes="(min-width: 1152px) 1152px, 100vw"
            preload
          />
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_18rem] lg:gap-16">
          <div className="flex max-w-2xl flex-col gap-5 text-lg leading-relaxed">
            {paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          {project.liveUrl ? (
            <aside className="lg:sticky lg:top-28 lg:self-start">
              <div className="rounded-xl border border-border bg-surface p-6">
                <p className="font-mono text-xs tracking-wider text-muted uppercase">{"// See it live"}</p>
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonStyles({ variant: "secondary", className: "mt-4 w-full" })}
                >
                  Visit the live site
                  <ExternalIcon className="size-4" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </div>
            </aside>
          ) : null}
        </div>
      </Container>
    </article>
  );
}

function ProjectSkeleton() {
  return (
    <Container className="pt-8 pb-8 sm:pt-12">
      <div aria-hidden="true" className="animate-pulse">
        <div className="h-5 w-24 rounded bg-surface-2" />
        <div className="mt-8 h-12 max-w-xl rounded bg-surface-2 sm:h-16" />
        <div className="mt-5 h-6 max-w-2xl rounded bg-surface-2" />
        <div className="mt-10 aspect-[16/10] rounded-2xl bg-surface-2 sm:aspect-[16/9]" />
      </div>
    </Container>
  );
}
