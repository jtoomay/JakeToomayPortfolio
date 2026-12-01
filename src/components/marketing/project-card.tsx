"use client";

import Link from "next/link";
import { m, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { ProjectImage } from "@/components/marketing/project-image";
import { ArrowRightIcon } from "@/components/ui/icons";
import { SlantTag } from "@/components/ui/slant-tag";
import type { Project } from "@/lib/types";

const MAX_TILT = 3;
const spring = { stiffness: 200, damping: 20 };

/** Result-first case card that tilts slightly toward a mouse cursor. */
export function ProjectCard({ project }: { project: Project }) {
  const reduceMotion = useReducedMotion();
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const springX = useSpring(rotateX, spring);
  const springY = useSpring(rotateY, spring);

  function handleMove(event: React.PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse" || reduceMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    rotateY.set(x * 2 * MAX_TILT);
    rotateX.set(-y * 2 * MAX_TILT);
  }

  function reset() {
    rotateX.set(0);
    rotateY.set(0);
  }

  return (
    <m.article
      style={{ rotateX: springX, rotateY: springY, transformPerspective: 900 }}
      onPointerMove={handleMove}
      onPointerLeave={reset}
      className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface transition-[border-color,box-shadow] duration-300 hover:border-accent/50 hover:shadow-[0_30px_60px_-30px_rgb(136_8_48/0.45)]"
    >
      <div className="relative aspect-[16/10] overflow-hidden border-b border-border">
        <ProjectImage
          project={project}
          sizes="(min-width: 1024px) 384px, (min-width: 640px) 50vw, 100vw"
          className="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        {project.tags.length > 0 ? (
          <ul aria-label="Tags" className="flex flex-wrap gap-2">
            {project.tags.map((tag) => (
              <li key={tag}>
                <SlantTag>{tag}</SlantTag>
              </li>
            ))}
          </ul>
        ) : null}

        <h3 className="mt-4 font-display text-xl font-extrabold tracking-tight sm:text-2xl">
          <Link href={`/work/${project.slug}`} className="after:absolute after:inset-0">
            {project.title}
          </Link>
        </h3>
        <p className="mt-2 leading-relaxed text-muted">{project.summary}</p>

        <span
          aria-hidden="true"
          className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-semibold text-accent"
        >
          View project
          <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </m.article>
  );
}
