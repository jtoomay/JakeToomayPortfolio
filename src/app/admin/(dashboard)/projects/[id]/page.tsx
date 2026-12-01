import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { deleteProject } from "@/actions/projects";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { PageHeader } from "@/components/admin/page-header";
import { ProjectForm } from "@/components/admin/project-form";
import { ListSkeleton } from "@/components/admin/skeleton";
import { labelClass } from "@/components/admin/styles";
import { getProject } from "@/lib/queries/admin";
import { idSchema } from "@/lib/validation";

export const metadata: Metadata = { title: "Edit project" };

type Params = Promise<{ id: string }>;

export default function EditProjectPage({ params }: { params: Params }) {
  return (
    <>
      <PageHeader title="Edit project" back={{ href: "/admin/projects", label: "Projects" }} />
      <Suspense fallback={<ListSkeleton rows={2} />}>
        <EditProject params={params} />
      </Suspense>
    </>
  );
}

async function EditProject({ params }: { params: Params }) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();

  const project = await getProject(id);
  if (!project) notFound();

  return (
    <>
      {project.published && (
        <p className="mb-6 text-sm text-muted">
          Live at{" "}
          <Link href={`/work/${project.slug}`} className="font-mono text-accent hover:underline">
            /work/{project.slug}
          </Link>
        </p>
      )}
      <ProjectForm project={project} />
      <section className="mt-12 border-t border-border pt-6">
        <h2 className={labelClass}>Danger zone</h2>
        <p className="mt-2 mb-4 text-sm text-muted">Deletes the project and its image.</p>
        <ConfirmButton
          action={deleteProject.bind(null, project.id)}
          label="Delete project"
          prompt={`Delete “${project.title}” for good?`}
        />
      </section>
    </>
  );
}
