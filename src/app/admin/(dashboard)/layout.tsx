import type { ReactNode } from "react";
import { AdminShellNav } from "@/components/admin/admin-shell-nav";

// Access is enforced per page and per action with requireAdmin(); layouts
// don't re-render on navigation, so they can't be the security boundary.
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-bg text-text lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <AdminShellNav />
      <main id="content" className="min-w-0 px-4 pt-6 pb-16 sm:px-6 lg:px-10 lg:pt-10">
        <div className="mx-auto max-w-4xl">{children}</div>
      </main>
    </div>
  );
}
