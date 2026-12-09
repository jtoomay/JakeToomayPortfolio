"use client";

import { useEffect } from "react";
import { ButtonLink, buttonStyles } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { reportError } from "@/lib/report-error";
import { contactHref } from "@/lib/site";

/** Error UI for public pages. Renders inside the marketing layout, so the nav and footer stay. */
export default function MarketingError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    reportError(error, { boundary: "marketing", digest: error.digest });
  }, [error]);

  return (
    <section role="alert" aria-labelledby="error-title" className="py-20 sm:py-28">
      <Container>
        <p className="font-mono text-sm tracking-wider text-accent uppercase">
          {"// Error · Signal dropped"}
        </p>
        <h1
          id="error-title"
          className="mt-4 max-w-2xl font-display text-4xl leading-[1.02] font-black tracking-tight text-balance sm:text-6xl"
        >
          Something went wrong on this page.
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
          It&apos;s on my end, not yours. Try again, or reach out directly and I&apos;ll get back to you.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={() => retry()} className={buttonStyles({ size: "lg" })}>
            Try again
          </button>
          <ButtonLink href={contactHref} variant="secondary" size="lg">
            Book a free consult
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
