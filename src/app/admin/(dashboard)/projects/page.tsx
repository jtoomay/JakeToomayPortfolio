import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { moveProject, setProjectFeatured, setProjectPublished } from "@/actions/projects";
import { ActionButton, MoveButtons } from "@/components/admin/action-button";
import { PageHeader } from "@/components/admin/page-header";
import { ListSkeleton } from "@/components/admin/skeleton";
import { buttonClass, cardClass } from "@/components/admin/styles";
import { Tag } from "@/components/admin/tag";
import { listProjects } from "@/lib/queries/admin";
import type { AdminProject } from "@/lib/types";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsPage() {
  return (
    <>
      <PageHeader
        title="Projects"
        description="Published projects appear on /work. Featured ones also show on the homepage."
        action={
          <Link href="/admin/projects/new" className={buttonClass("primary")}>
            New project
          </Link>
        }
      />
      <Suspense fallback={<ListSkeleton />}>
        <ProjectList />
      </Suspense>
    </>
  );
}

async function ProjectList() {
  const projects = await listProjects();

  if (projects.length === 0) {
    return <p className={`${cardClass} text-muted`}>No projects yet. Add your first one.</p>;
  }

  return (
    <ol className="space-y-3">
      {projects.map((project, index) => (
        <li key={project.id}>
          <ProjectCard project={project} isFirst={index === 0} isLast={index === projects.length - 1} />
        </li>
      ))}
    </ol>
  );
}

function ProjectCard({
  project,
  isFirst,
  isLast,
}: {
  project: AdminProject;
  isFirst: boolean;
  isLast: boolean;
}) {
  return (
    <article className={`${cardClass} flex flex-col gap-4 sm:flex-row sm:items-center`}>
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <div className="relative aspect-[16/10] w-24 shrink-0 overflow-hidden rounded border border-border bg-surface-2 sm:w-32">
          {project.imageUrl ? (
            <Image src={project.imageUrl} alt="" fill sizes="128px" className="object-cover" />
          ) : (
            <span className="absolute inset-0 grid place-items-center font-mono text-[0.625rem] uppercase text-muted">
              No image
            </span>
          )}
        </div>
        <div className="min-w-0">
          <h2 className="truncate font-semibold">
            <Link href={`/admin/projects/${project.id}`} className="hover:text-accent">
              {project.title}
            </Link>
          </h2>
          <p className="truncate font-mono text-xs text-muted">/work/{project.slug}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {project.published ? <Tag tone="accent">Published</Tag> : <Tag>Draft</Tag>}
            {project.featured && <Tag tone="arcade">Featured</Tag>}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <MoveButtons
          moveUp={moveProject.bind(null, project.id, "up")}
          moveDown={moveProject.bind(null, project.id, "down")}
          isFirst={isFirst}
          isLast={isLast}
          itemName={project.title}
        />
        <ActionButton action={setProjectPublished.bind(null, project.id, !project.published)}>
          {project.published ? "Unpublish" : "Publish"}
        </ActionButton>
        <ActionButton action={setProjectFeatured.bind(null, project.id, !project.featured)}>
          {project.featured ? "Unfeature" : "Feature"}
        </ActionButton>
        <Link href={`/admin/projects/${project.id}`} className={buttonClass("secondary")}>
          Edit
        </Link>
      </div>
    </article>
  );
}
