"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { CloseIcon, MailIcon, MenuIcon } from "@/components/ui/icons";
import { Logo } from "@/components/ui/logo";
import { contactHref, hero, nav, site } from "@/lib/site";

/**
 * Slide-out navigation for phones and tablets. Uses a native modal <dialog>,
 * which provides focus trapping, Escape-to-close, and an inert background for free.
 */
export function MobileDrawer() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  function show() {
    dialogRef.current?.showModal();
    setOpen(true);
  }

  function close() {
    dialogRef.current?.close();
  }

  return (
    <>
      <button
        type="button"
        onClick={show}
        aria-label="Open menu"
        aria-expanded={open}
        aria-controls="mobile-drawer"
        className="inline-flex size-11 items-center justify-center rounded-md text-text hover:bg-surface-2 lg:hidden"
      >
        <MenuIcon className="size-6" />
      </button>

      <dialog
        id="mobile-drawer"
        ref={dialogRef}
        aria-label="Menu"
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className="drawer border-l border-border bg-surface text-text lg:hidden"
      >
        <div className="flex h-full flex-col px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className="flex h-14 items-center justify-between">
            <Logo className="h-8 w-auto" />
            <button
              type="button"
              onClick={close}
              aria-label="Close menu"
              className="inline-flex size-11 items-center justify-center rounded-md hover:bg-surface-2"
            >
              <CloseIcon className="size-6" />
            </button>
          </div>

          <nav aria-label="Mobile" className="mt-8">
            <ul className="flex flex-col">
              {nav.map((item, index) => (
                <li key={item.href} className="border-b border-border">
                  <Link
                    href={item.href}
                    onClick={close}
                    className="flex min-h-14 items-center gap-4 py-2 font-display text-2xl font-extrabold tracking-tight"
                  >
                    <span className="font-mono text-xs font-medium text-accent">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="mt-auto flex flex-col gap-4">
            <ButtonLink href={contactHref} onClick={close} size="lg" className="w-full">
              {hero.primaryCta}
            </ButtonLink>
            <a
              href={`mailto:${site.email}`}
              className="inline-flex min-h-11 items-center justify-center gap-2 text-sm text-muted hover:text-text"
            >
              <MailIcon className="size-4" />
              {site.email}
            </a>
          </div>
        </div>
      </dialog>
    </>
  );
}
