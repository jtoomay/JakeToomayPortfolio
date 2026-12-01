"use client";

import { m, useMotionValue, useReducedMotion, useSpring } from "motion/react";

const MAX_OFFSET = 6;
const spring = { stiffness: 260, damping: 18, mass: 0.4 };

function clamp(value: number) {
  return Math.max(-1, Math.min(1, value));
}

/** Pulls its child up to 6px toward a mouse cursor. Inert for touch and reduced motion. */
export function Magnetic({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const reduceMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, spring);
  const springY = useSpring(y, spring);

  function handleMove(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || reduceMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    x.set(clamp((event.clientX - rect.left - rect.width / 2) / (rect.width / 2)) * MAX_OFFSET);
    y.set(clamp((event.clientY - rect.top - rect.height / 2) / (rect.height / 2)) * MAX_OFFSET);
  }

  function reset() {
    x.set(0);
    y.set(0);
  }

  return (
    <m.div
      className={`inline-flex ${className}`}
      style={{ x: springX, y: springY }}
      onPointerMove={handleMove}
      onPointerLeave={reset}
    >
      {children}
    </m.div>
  );
}
