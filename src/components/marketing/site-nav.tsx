"use client";

import { useState } from "react";
import Link from "next/link";
import { useMotionValueEvent, useScroll } from "motion/react";
import { MobileDrawer } from "@/components/marketing/mobile-drawer";
import { ThemeToggle } from "@/components/theme-toggle";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Logo } from "@/components/ui/logo";
import { contactHref, nav } from "@/lib/site";

const SCROLL_THRESHOLD = 40;

export function SiteNav() {
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > SCROLL_THRESHOLD));

  return (
    <header
      data-scrolled={scrolled}
      className="group sticky top-0 z-40 border-b border-transparent transition-[background-color,border-color] duration-300 data-[scrolled=true]:border-border data-[scrolled=true]:bg-bg/80 data-[scrolled=true]:backdrop-blur-md"
    >
      <Container className="flex h-16 items-center gap-2 transition-[height] duration-300 lg:h-20 lg:group-data-[scrolled=true]:h-16">
        <Link href="/" className="mr-auto shrink-0 rounded-sm" aria-label="Home">
          <Logo className="h-8 w-auto transition-[height] duration-300 lg:h-11 lg:group-data-[scrolled=true]:h-9" />
        </Link>

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-flex h-11 items-center rounded-md px-3 text-sm font-medium text-muted transition-colors hover:text-text"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <ThemeToggle />
        <ButtonLink href={contactHref} size="sm" className="lg:ml-2">
          Free consult
        </ButtonLink>
        <MobileDrawer />
      </Container>
    </header>
  );
}
