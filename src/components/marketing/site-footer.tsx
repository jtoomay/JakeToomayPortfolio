import Link from "next/link";
import { cacheLife } from "next/cache";
import { Container } from "@/components/ui/container";
import { MailIcon, PinIcon } from "@/components/ui/icons";
import { Logo } from "@/components/ui/logo";
import { nav, site } from "@/lib/site";

/** Cached so the current year is computed outside the prerender's time-sensitive scope. */
async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export function SiteFooter() {
  return (
    // Bottom padding matches the mobile CTA bar so the bar never covers the footer.
    <footer className="border-t border-border bg-surface pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0">
      <Container className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr] lg:py-20">
        <div className="flex flex-col items-start gap-4">
          <Link href="/" aria-label="Home" className="rounded-sm">
            <Logo className="h-10 w-auto" />
          </Link>
          <div>
            <p className="font-display text-lg font-extrabold tracking-tight">{site.name}</p>
            <p className="font-mono text-xs tracking-wide text-muted uppercase">
              A {site.legalName} company
            </p>
          </div>
        </div>

        <nav aria-label="Footer">
          <p className="font-mono text-xs tracking-wider text-muted uppercase">{"// Explore"}</p>
          <ul className="mt-3 grid grid-cols-2 gap-x-6 sm:grid-cols-1">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-flex min-h-11 items-center text-sm hover:text-accent"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className="font-mono text-xs tracking-wider text-muted uppercase">{"// Contact"}</p>
          <ul className="mt-3 flex flex-col">
            <li>
              <a
                href={`mailto:${site.email}`}
                className="inline-flex min-h-11 items-center gap-2 text-sm hover:text-accent"
              >
                <MailIcon className="size-4 text-accent" />
                {site.email}
              </a>
            </li>
            <li className="inline-flex min-h-11 items-center gap-2 text-sm">
              <PinIcon className="size-4 text-accent" />
              {site.city}, {site.region}
            </li>
          </ul>
        </div>
      </Container>

      <div className="border-t border-border">
        <Container className="flex flex-col gap-1 py-6 text-xs text-muted sm:flex-row sm:justify-between">
          <p>
            © <CurrentYear /> {site.legalName}. All rights reserved.
          </p>
          <p className="font-mono">Built by Jake in {site.city}, {site.region}</p>
        </Container>
      </div>
    </footer>
  );
}
