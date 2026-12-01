import Image from "next/image";
import type { Project } from "@/lib/types";

function initials(title: string) {
  return title
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

/**
 * Fills its (relatively positioned) parent with the project image,
 * or a branded slanted-grid placeholder when there isn't one.
 */
export function ProjectImage({
  project,
  sizes,
  alt = "",
  preload = false,
  className = "",
}: {
  project: Pick<Project, "title" | "imageUrl">;
  sizes: string;
  alt?: string;
  preload?: boolean;
  className?: string;
}) {
  if (project.imageUrl) {
    return (
      <Image
        src={project.imageUrl}
        alt={alt}
        fill
        sizes={sizes}
        preload={preload}
        className={`object-cover ${className}`}
      />
    );
  }

  return (
    <div
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      className={`absolute inset-0 flex items-center justify-center overflow-hidden bg-surface-2 ${className}`}
    >
      <div aria-hidden="true" className="bg-signal absolute inset-0 text-brand/10 dark:text-glow/15" />
      <div
        aria-hidden="true"
        className="absolute -inset-x-10 top-1/2 h-24 -translate-y-1/2 -skew-y-8 bg-brand/90"
      />
      <span
        aria-hidden="true"
        className="relative font-display text-5xl font-black tracking-tight text-brand-foreground sm:text-6xl"
      >
        {initials(project.title)}
      </span>
    </div>
  );
}
