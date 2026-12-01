import { Container } from "@/components/ui/container";
import { PinIcon } from "@/components/ui/icons";
import { SlantTag } from "@/components/ui/slant-tag";
import { localBadge, platforms } from "@/lib/site";

export function TrustStrip() {
  return (
    <div className="border-y border-border bg-surface">
      <Container className="flex flex-col items-center gap-4 py-6 sm:flex-row sm:justify-between">
        <div className="flex flex-col items-center gap-3 sm:flex-row">
          <p className="font-mono text-xs tracking-wider text-muted uppercase">Builds for</p>
          <ul aria-label="Platforms" className="flex flex-wrap justify-center gap-2">
            {platforms.map((platform) => (
              <li key={platform}>
                <SlantTag>{platform}</SlantTag>
              </li>
            ))}
          </ul>
        </div>
        <p className="inline-flex items-center gap-2 text-sm font-medium">
          <PinIcon className="size-4 text-accent" />
          {localBadge}
        </p>
      </Container>
    </div>
  );
}
