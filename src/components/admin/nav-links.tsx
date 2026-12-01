import Link from "next/link";
import type { ReactNode } from "react";

const LINKS = [
  { href: "/admin", label: "Inbox", section: "/admin/inbox" },
  { href: "/admin/projects", label: "Projects", section: "/admin/projects" },
  { href: "/admin/testimonials", label: "Testimonials", section: "/admin/testimonials" },
  { href: "/admin/settings", label: "Settings", section: "/admin/settings" },
];

function isActive(pathname: string | null, href: string, section: string) {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${section}/`);
}

/**
 * Horizontal tabs on phones, vertical list in the lg sidebar.
 * `pathname` is null while the current URL isn't known (prerendered fallback).
 */
export function NavLinks({ pathname, inboxBadge }: { pathname: string | null; inboxBadge: ReactNode }) {
  return (
    <nav aria-label="Admin" className="overflow-x-auto px-2 lg:overflow-visible lg:px-3">
      <ul className="flex gap-1 lg:flex-col">
        {LINKS.map(({ href, label, section }) => {
          const active = isActive(pathname, href, section);
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center gap-2 whitespace-nowrap border-b-2 px-3 text-sm font-medium transition-colors lg:rounded-md lg:border-b-0 lg:border-l-2 ${
                  active
                    ? "border-accent text-text lg:bg-surface-2"
                    : "border-transparent text-muted hover:text-text lg:hover:bg-surface-2"
                }`}
              >
                {label}
                {href === "/admin" && inboxBadge}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
