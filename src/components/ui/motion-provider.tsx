"use client";

import { LazyMotion, MotionConfig, domAnimation } from "motion/react";

/** Loads the small motion feature bundle once and honors the OS reduced-motion setting. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
