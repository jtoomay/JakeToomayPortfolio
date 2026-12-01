import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminOnly } from "@/components/admin/admin-only";
import { PageHeader } from "@/components/admin/page-header";
import { ProjectForm } from "@/components/admin/project-form";
import { ListSkeleton } from "@/components/admin/skeleton";

export const metadata: Metadata = { title: "New project" };

export default function NewProjectPage() {
  return (
    <>
      <PageHeader title="New project" back={{ href: "/admin/projects", label: "Projects" }} />
      <Suspense fallback={<ListSkeleton rows={2} />}>
        <AdminOnly>
          <ProjectForm />
        </AdminOnly>
      </Suspense>
    </>
  );
}
