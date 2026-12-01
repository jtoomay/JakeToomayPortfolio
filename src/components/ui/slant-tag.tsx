/** A small mono tag slanted 8° to echo the logo banner. */
export function SlantTag({
  children,
  tone = "default",
  className = "",
}: {
  children: React.ReactNode;
  tone?: "default" | "brand";
  className?: string;
}) {
  const toneClass =
    tone === "brand" ? "bg-brand text-brand-foreground" : "border border-border bg-surface-2 text-muted";

  return (
    <span className={`inline-flex -skew-x-8 items-center rounded-sm px-2.5 py-1 ${toneClass} ${className}`}>
      <span className="skew-x-8 font-mono text-[0.7rem] font-medium tracking-wide uppercase">{children}</span>
    </span>
  );
}
