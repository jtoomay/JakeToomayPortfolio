"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { NavLinks } from "./nav-links";

export function ActiveNavLinks({ inboxBadge }: { inboxBadge: ReactNode }) {
  return <NavLinks pathname={usePathname()} inboxBadge={inboxBadge} />;
}
