"use client";

import { useEffect, useRef } from "react";
import { animate, m, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";

/**
 * Renders the final number on the server, then counts up from zero
 * the first time it scrolls into view.
 */
export function CountUp({
  value,
  prefix = "",
  suffix = "",
}: {
  value: number;
  prefix?: string;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -60px 0px" });
  const reduceMotion = useReducedMotion();
  const count = useMotionValue(value);
  const text = useTransform(
    count,
    (latest) => `${prefix}${Math.round(latest).toLocaleString("en-US")}${suffix}`,
  );

  useEffect(() => {
    if (!inView || reduceMotion) return;
    count.set(0);
    const controls = animate(count, value, { duration: 1.4, ease: [0.2, 0.7, 0.2, 1] });
    return () => controls.stop();
  }, [inView, reduceMotion, count, value]);

  return (
    <m.span ref={ref} className="tabular-nums">
      {text}
    </m.span>
  );
}
