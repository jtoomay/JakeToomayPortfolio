import Link from "next/link";
import type { ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  description?: string;
  back?: { href: string; label: string };
  action?: ReactNode;
};

export function PageHeader({ title, description, back, action }: PageHeaderProps) {
  return (
    <header className="mb-6 space-y-3 sm:mb-8">
      {back && (
        <Link
          href={back.href}
          className="-ml-2 inline-flex min-h-11 items-center px-2 font-mono text-xs uppercase tracking-wider text-muted hover:text-text"
        >
          ← {back.label}
        </Link>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-black tracking-tight sm:text-3xl">{title}</h1>
          {description && <p className="mt-1 text-muted">{description}</p>}
        </div>
        {action}
      </div>
    </header>
  );
}
