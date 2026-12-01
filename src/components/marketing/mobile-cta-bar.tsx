"use client";

import { useEffect } from "react";
import { ButtonLink } from "@/components/ui/button";
import { contactHref } from "@/lib/site";

const HIDDEN_ATTRIBUTE = "data-cta-hidden";

/**
 * Sticky "Free consult" bar for phones and tablets (hidden at lg+). The marketing
 * layout reserves matching bottom padding so it never covers the footer.
 */
export function MobileCtaBar() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg/90 backdrop-blur-md transition-transform duration-300 lg:hidden [[data-cta-hidden]_&]:translate-y-full">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
        <p className="min-w-0 flex-1 text-sm leading-tight">
          <span className="block font-semibold">Free consultation</span>
          <span className="block text-muted">Reply within 1 business day</span>
        </p>
        <ButtonLink href={contactHref} size="sm">
          Free consult
        </ButtonLink>
      </div>
    </div>
  );
}

/** Slides the bar away while the given element (the contact form) is on screen. */
export function useHideMobileCtaWhileVisible(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const root = document.documentElement;
    const observer = new IntersectionObserver(([entry]) => {
      root.toggleAttribute(HIDDEN_ATTRIBUTE, entry.isIntersecting);
    });
    observer.observe(element);

    return () => {
      observer.disconnect();
      root.removeAttribute(HIDDEN_ATTRIBUTE);
    };
  }, [ref]);
}
