import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { AdminOnly } from "@/components/admin/admin-only";
import { PageHeader } from "@/components/admin/page-header";
import { ListSkeleton } from "@/components/admin/skeleton";
import { buttonClass, cardClass, labelClass } from "@/components/admin/styles";
import { Tag } from "@/components/admin/tag";
import { gaMeasurementId, getSupabaseConfig, siteUrl } from "@/lib/env";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Read-only status of how this site is configured." />
      <Suspense fallback={<ListSkeleton />}>
        <AdminOnly>
          <Settings />
        </AdminOnly>
      </Suspense>
    </>
  );
}

function Settings() {
  const supabase = getSupabaseConfig();
  const isLocal = supabase ? /^https?:\/\/(127\.0\.0\.1|localhost)/.test(supabase.url) : false;

  return (
    <div className="space-y-4">
      <Section
        title="Google Analytics"
        status={gaMeasurementId ? <Tag tone="accent">Configured</Tag> : <Tag>Not configured</Tag>}
      >
        {gaMeasurementId ? (
          <p>
            Tracking marketing pages with <code className="font-mono text-accent">{gaMeasurementId}</code>.
            Admin pages are never tracked.
          </p>
        ) : (
          <p>No measurement ID is set, so no tracking script loads.</p>
        )}
        <ol className="list-decimal space-y-1 pl-5 text-muted">
          <li>
            In Google Analytics, create a GA4 web data stream for {siteUrl} and copy its ID (G-XXXXXXXXXX).
          </li>
          <li>
            Add <code className="font-mono text-text">NEXT_PUBLIC_GA_MEASUREMENT_ID</code> to the production
            environment variables on your host. Leave it empty locally so QA traffic isn&apos;t counted.
          </li>
          <li>Redeploy. The value is baked in at build time.</li>
        </ol>
        <a
          href="https://analytics.google.com"
          target="_blank"
          rel="noreferrer"
          className={`${buttonClass("secondary")} w-full sm:w-auto`}
        >
          Open Google Analytics ↗
        </a>
      </Section>

      <Section title="Contact email">
        <p>
          Shown on the site as <span className="font-mono text-accent">{site.email}</span>. Change it in{" "}
          <code className="font-mono">src/lib/site.ts</code>. New messages arrive in the Inbox here.
        </p>
      </Section>

      <Section
        title="Supabase"
        status={
          supabase ? (
            <Tag tone={isLocal ? "arcade" : "accent"}>{isLocal ? "Local" : "Hosted"}</Tag>
          ) : (
            <Tag>Missing</Tag>
          )
        }
      >
        {supabase ? (
          <dl className="space-y-2">
            <div>
              <dt className={labelClass}>Project URL</dt>
              <dd className="font-mono text-sm break-all">{supabase.url}</dd>
            </div>
            <div>
              <dt className={labelClass}>Site URL</dt>
              <dd className="font-mono text-sm break-all">{siteUrl}</dd>
            </div>
          </dl>
        ) : (
          <p>Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.</p>
        )}
        <p className="text-muted">
          {isLocal
            ? "Local QA database. Open Studio from the STUDIO_URL printed by `pnpm supabase status`."
            : "Manage data, users and backups in the Supabase dashboard."}
        </p>
      </Section>
    </div>
  );
}

function Section({ title, status, children }: { title: string; status?: ReactNode; children: ReactNode }) {
  return (
    <section className={`${cardClass} space-y-3`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-black">{title}</h2>
        {status}
      </div>
      {children}
    </section>
  );
}
