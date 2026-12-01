"use client";

import { m } from "motion/react";

/** Fades content up once as it scrolls into view. Never wrap the hero headline in this. */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -80px 0px" }}
      transition={{ duration: 0.6, ease: [0.21, 0.6, 0.35, 1], delay }}
    >
      {children}
    </m.div>
  );
}
