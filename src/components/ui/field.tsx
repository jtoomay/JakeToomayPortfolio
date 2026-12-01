import { ChevronDownIcon } from "@/components/ui/icons";

export const controlStyles =
  "w-full rounded-md border border-border bg-bg px-3.5 text-base text-text placeholder:text-muted/70 transition-colors hover:border-muted focus:border-accent focus-visible:outline-offset-1 aria-invalid:border-accent";

/** Label + control + error message. Spread `invalidProps(id, error)` onto the control. */
export function Field({
  id,
  label,
  optional = false,
  error,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="flex items-baseline justify-between text-sm font-medium">
        {label}
        {optional ? <span className="font-mono text-xs font-normal text-muted">optional</span> : null}
      </label>
      {children}
      {error ? (
        <p id={errorIdFor(id)} className="text-sm text-accent">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function errorIdFor(id: string) {
  return `${id}-error`;
}

/** Accessibility props for a control, based on whether it has an error. */
export function invalidProps(id: string, error?: string) {
  return error ? { "aria-invalid": true, "aria-describedby": errorIdFor(id) } : {};
}

export function Select({
  options,
  placeholder,
  className = "",
  ...props
}: React.ComponentProps<"select"> & {
  options: readonly { value: string; label: string }[];
  placeholder: string;
}) {
  return (
    <div className="relative">
      <select className={`${controlStyles} h-12 appearance-none pr-10 ${className}`} {...props}>
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-muted" />
    </div>
  );
}
