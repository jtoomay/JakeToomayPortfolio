import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/actions/auth";
import { countNewSubmissions } from "@/lib/queries/admin";
import { ActiveNavLinks } from "./active-nav-links";
import { NavLinks } from "./nav-links";
import { SubmitButton } from "./submit-button";

async function NewCountBadge() {
  const count = await countNewSubmissions();
  if (count === 0) return null;
  return (
    <span className="rounded-full bg-brand px-2 py-0.5 font-mono text-xs text-brand-foreground">
      {count}
      <span className="sr-only"> new</span>
    </span>
  );
}

function SiteLinks({ className }: { className: string }) {
  return (
    <div className={className}>
      <Link
        href="/"
        className="flex min-h-11 items-center rounded-md px-3 text-sm text-muted hover:bg-surface-2 hover:text-text"
      >
        View site
      </Link>
      <form action={signOut}>
        <SubmitButton variant="secondary" className="w-full lg:justify-start">
          Sign out
        </SubmitButton>
      </form>
    </div>
  );
}

/** Top bar + tab row on phones; sticky sidebar from lg up. */
export function AdminShellNav() {
  const badge = (
    <Suspense fallback={null}>
      <NewCountBadge />
    </Suspense>
  );

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface lg:flex lg:h-dvh lg:flex-col lg:border-r lg:border-b-0">
      <div className="flex h-14 items-center justify-between gap-2 px-4 lg:h-auto lg:px-6 lg:pt-8 lg:pb-6">
        <Link href="/admin" className="flex min-h-11 items-baseline gap-2">
          <span className="font-display text-lg font-black tracking-tight">TOOMAY</span>
          <span className="font-mono text-xs uppercase tracking-widest text-accent">admin</span>
        </Link>
        <SiteLinks className="flex items-center gap-1 lg:hidden" />
      </div>

      {/* usePathname suspends on routes with dynamic params, so give it an inactive fallback. */}
      <Suspense fallback={<NavLinks pathname={null} inboxBadge={badge} />}>
        <ActiveNavLinks inboxBadge={badge} />
      </Suspense>

      <SiteLinks className="mt-auto hidden space-y-2 border-t border-border p-4 lg:block" />
    </header>
  );
}
