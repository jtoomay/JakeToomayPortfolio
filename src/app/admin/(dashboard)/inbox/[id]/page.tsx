import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import {
  archiveSubmission,
  deleteSubmission,
  markSubmissionUnread,
  restoreSubmission,
} from "@/actions/submissions";
import { ActionButton } from "@/components/admin/action-button";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { formatDateTime } from "@/components/admin/format";
import { MarkAsRead } from "@/components/admin/mark-as-read";
import { PageHeader } from "@/components/admin/page-header";
import { ListSkeleton } from "@/components/admin/skeleton";
import { buttonClass, cardClass, labelClass } from "@/components/admin/styles";
import { BUDGET_RANGES, PROJECT_TYPES, labelFor } from "@/lib/contact-options";
import { getSubmission } from "@/lib/queries/admin";
import type { Submission } from "@/lib/types";
import { idSchema } from "@/lib/validation";

export const metadata: Metadata = { title: "Message" };

type Params = Promise<{ id: string }>;

export default function SubmissionPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<ListSkeleton rows={1} />}>
      <SubmissionDetail params={params} />
    </Suspense>
  );
}

async function SubmissionDetail({ params }: { params: Params }) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();

  const submission = await getSubmission(id);
  if (!submission) notFound();

  const projectType = labelFor(PROJECT_TYPES, submission.projectType);

  return (
    <article>
      {submission.status === "new" && <MarkAsRead id={submission.id} />}
      <PageHeader
        title={submission.name}
        back={{ href: "/admin", label: "Inbox" }}
        action={
          <a href={replyHref(submission, projectType)} className={buttonClass("primary")}>
            Reply by email
          </a>
        }
      />

      <dl className={`${cardClass} grid gap-4 sm:grid-cols-2`}>
        <Detail label="Email">
          <a
            href={`mailto:${submission.email}`}
            className="break-all text-accent underline-offset-4 hover:underline"
          >
            {submission.email}
          </a>
        </Detail>
        <Detail label="Received">{formatDateTime(submission.createdAt)}</Detail>
        <Detail label="Project type">{projectType}</Detail>
        <Detail label="Budget">{labelFor(BUDGET_RANGES, submission.budgetRange)}</Detail>
        {submission.company && <Detail label="Company">{submission.company}</Detail>}
      </dl>

      <section aria-label="Message" className={`${cardClass} mt-4`}>
        <p className="whitespace-pre-wrap break-words leading-relaxed">{submission.message}</p>
      </section>

      <div className="mt-6 flex flex-wrap items-start gap-2">
        {submission.status === "archived" ? (
          <ActionButton action={restoreSubmission.bind(null, submission.id)}>Move to inbox</ActionButton>
        ) : (
          <>
            <ActionButton action={markSubmissionUnread.bind(null, submission.id)}>Mark unread</ActionButton>
            <ActionButton action={archiveSubmission.bind(null, submission.id)}>Archive</ActionButton>
          </>
        )}
        <ConfirmButton
          action={deleteSubmission.bind(null, submission.id)}
          label="Delete"
          prompt="Delete this message for good?"
        />
      </div>
    </article>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className={labelClass}>{label}</dt>
      <dd className="mt-1">{children}</dd>
    </div>
  );
}

function replyHref(submission: Submission, projectType: string) {
  const subject = `Re: your ${projectType.toLowerCase()} project`;
  const firstName = submission.name.split(" ")[0];
  const body = `Hi ${firstName},\n\nThanks for reaching out about your project.\n\n`;
  return `mailto:${submission.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
