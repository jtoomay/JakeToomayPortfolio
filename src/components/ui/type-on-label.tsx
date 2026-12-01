"use client";

import { m, useReducedMotion } from "motion/react";

const container = { visible: { transition: { staggerChildren: 0.035 } } };
const character = { hidden: { opacity: 0 }, visible: { opacity: 1 } };

/** Mono "// 01 Label" that types itself out the first time it scrolls into view. */
export function TypeOnLabel({ text, className = "" }: { text: string; className?: string }) {
  const reduceMotion = useReducedMotion();

  return (
    <m.p
      className={`font-mono text-xs font-medium tracking-wider uppercase sm:text-sm ${className}`}
      variants={container}
      initial={reduceMotion ? false : "hidden"}
      whileInView="visible"
      viewport={{ once: true }}
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {Array.from(text).map((char, index) => (
          <m.span key={index} variants={character}>
            {char}
          </m.span>
        ))}
        <span className="type-caret" />
      </span>
    </m.p>
  );
}
