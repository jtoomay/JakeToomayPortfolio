"use client";

import { useEffect, useRef } from "react";

type Packet = {
  axis: "x" | "y";
  /** Position across the grid plane, 0–1. Snapped to the nearest grid line in CSS. */
  at: number;
  duration: number;
  delay: number;
  tone?: "arcade";
};

// The first four are the only ones shown on phones.
const packets: Packet[] = [
  { axis: "y", at: 0.5, duration: 8, delay: -1 },
  { axis: "x", at: 0.8, duration: 7, delay: -3 },
  { axis: "y", at: 0.58, duration: 10, delay: -6, tone: "arcade" },
  { axis: "x", at: 0.7, duration: 9, delay: -2 },
  { axis: "y", at: 0.66, duration: 11, delay: -4 },
  { axis: "x", at: 0.9, duration: 6.5, delay: -5 },
  { axis: "y", at: 0.72, duration: 12, delay: -8 },
  { axis: "x", at: 0.62, duration: 9.5, delay: -7 },
];

/**
 * Decorative hero background. Everything renders as CSS (see globals.css, "Signal Grid");
 * this component only pauses animation off-screen and drives the cursor spotlight.
 */
export function SignalGrid() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grid = ref.current;
    const host = grid?.parentElement;
    if (!grid || !host) return;

    const observer = new IntersectionObserver(([entry]) => {
      grid.toggleAttribute("data-paused", !entry.isIntersecting);
    });
    observer.observe(host);

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    function handleMove(event: PointerEvent) {
      if (!finePointer.matches || reducedMotion.matches || !host || !grid) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = host.getBoundingClientRect();
        grid.style.setProperty("--mx", `${event.clientX - rect.left}px`);
        grid.style.setProperty("--my", `${event.clientY - rect.top}px`);
        grid.setAttribute("data-pointer", "");
      });
    }

    function handleLeave() {
      cancelAnimationFrame(frame);
      grid?.removeAttribute("data-pointer");
    }

    host.addEventListener("pointermove", handleMove);
    host.addEventListener("pointerleave", handleLeave);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      host.removeEventListener("pointermove", handleMove);
      host.removeEventListener("pointerleave", handleLeave);
    };
  }, []);

  return (
    <div ref={ref} className="signal-grid" aria-hidden="true">
      <div className="sg-aurora" />
      <div className="sg-aurora" />
      <div className="sg-aurora" />

      <div className="sg-grid">
        <div className="sg-plane">
          {packets.map((packet, index) => (
            <span
              key={index}
              className="sg-packet"
              data-axis={packet.axis}
              data-tone={packet.tone}
              style={
                {
                  "--at": packet.at,
                  "--dur": `${packet.duration}s`,
                  "--delay": `${packet.delay}s`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      </div>

      <div className="sg-spot" />
      <div className="sg-scrim" />
    </div>
  );
}
