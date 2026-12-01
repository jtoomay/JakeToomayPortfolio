import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { formatDateTime } from "@/components/admin/format";
import { PageHeader } from "@/components/admin/page-header";
import { ListSkeleton } from "@/components/admin/skeleton";
import { cardClass } from "@/components/admin/styles";
import { Tag } from "@/components/admin/tag";
import { PROJECT_TYPES, labelFor } from "@/lib/contact-options";
import { listSubmissions, type InboxFilter } from "@/lib/queries/admin";
import type { Submission } from "@/lib/types";

export const metadata: Metadata = { title: "Inbox" };

const FILTERS: { value: InboxFilter; label: string }[] = [
  { value: "inbox", label: "All" },
  { value: "new", label: "New" },
  { value: "read", label: "Read" },
  { value: "archived", label: "Archived" },
];

type SearchParams = Promise<{ status?: string | string[] }>;

function parseFilter(status: string | string[] | undefined): InboxFilter {
  return FILTERS.find((filter) => filter.value === status)?.value ?? "inbox";
}

export default function InboxPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader title="Inbox" description="Messages from the contact form." />
      <Suspense fallback={<ListSkeleton />}>
        <Inbox searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Inbox({ searchParams }: { searchParams: SearchParams }) {
  const filter = parseFilter((await searchParams).status);
  const submissions = await listSubmissions(filter);

  return (
    <>
      <nav aria-label="Filter messages" className="mb-4 flex gap-1 overflow-x-auto">
        {FILTERS.map(({ value, label }) => (
          <Link
            key={value}
            href={value === "inbox" ? "/admin" : `/admin?status=${value}`}
            aria-current={value === filter ? "page" : undefined}
            className={`flex min-h-11 shrink-0 items-center rounded-md px-4 font-mono text-xs uppercase tracking-wider ${
              value === filter ? "bg-surface-2 text-text" : "text-muted hover:text-text"
            }`}
          >
            {label}
          </Link>
        ))}
      </nav>

      {submissions.length === 0 ? (
        <p className={`${cardClass} text-muted`}>
          {filter === "archived" ? "Nothing archived." : "No messages here yet."}
        </p>
      ) : (
        <ul className="space-y-3">
          {submissions.map((submission) => (
            <li key={submission.id}>
              <SubmissionCard submission={submission} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function SubmissionCard({ submission }: { submission: Submission }) {
  const isNew = submission.status === "new";

  return (
    <Link
      href={`/admin/inbox/${submission.id}`}
      className={`${cardClass} block transition-colors hover:border-accent/60 ${isNew ? "border-l-4 border-l-accent" : ""}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className={`min-w-0 truncate ${isNew ? "font-semibold" : ""}`}>{submission.name}</p>
        <time dateTime={submission.createdAt} className="font-mono text-xs text-muted">
          {formatDateTime(submission.createdAt)}
        </time>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {isNew && <Tag tone="accent">New</Tag>}
        {submission.status === "archived" && <Tag>Archived</Tag>}
        <Tag tone="arcade">{labelFor(PROJECT_TYPES, submission.projectType)}</Tag>
      </div>
      <p className="mt-2 line-clamp-2 text-sm text-muted">{submission.message}</p>
    </Link>
  );
}
