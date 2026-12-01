import Image from "next/image";
import { site } from "@/lib/site";

/** The single place the brand mark is referenced. Swap the file here to rebrand. */
export function Logo({ className = "h-9 w-auto" }: { className?: string }) {
  return (
    <Image
      src="/logo.png"
      alt={site.name}
      width={298}
      height={112}
      loading="eager"
      className={className}
    />
  );
}
