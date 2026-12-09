import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Logo } from "@/components/ui/logo";
import { contactHref } from "@/lib/site";

export default function NotFound() {
  return (
    <div className="relative isolate flex flex-1 flex-col overflow-hidden">
      <div
        aria-hidden="true"
        className="bg-signal absolute inset-0 -z-10 text-brand/[0.06] dark:text-glow/[0.08]"
      />

      <Container className="flex h-16 items-center justify-between lg:h-20">
        <Link href="/" aria-label="Home" className="rounded-sm">
          <Logo className="h-8 w-auto lg:h-11" />
        </Link>
        <ThemeToggle />
      </Container>

      <main id="content" className="flex flex-1 items-center py-16">
        <Container>
          <p className="font-mono text-sm tracking-wider text-accent uppercase">
            {"// Error 404 · Signal lost"}
          </p>
          <h1 className="mt-4 font-display text-[clamp(5rem,22vw,12rem)] leading-[0.85] font-black tracking-tighter">
            404
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
            This page doesn&apos;t exist, or it moved. The good stuff is one click away.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/" size="lg">
              Back to home
            </ButtonLink>
            <ButtonLink href={contactHref} variant="secondary" size="lg">
              Book a free consult
            </ButtonLink>
          </div>
        </Container>
      </main>
    </div>
  );
}
