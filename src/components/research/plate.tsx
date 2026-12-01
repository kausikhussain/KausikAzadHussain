import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A "scientific plate" frame: hairline border, crop/registration marks in the
 * corners, a numbered figure header and a caption that always states whether
 * the figure is illustrative. Server-safe (no hooks).
 */
export function Plate({
  fig,
  title,
  meta,
  caption,
  children,
  className,
  bodyClassName,
}: {
  /** e.g. "R1" */
  fig: string;
  title: string;
  /** Small right-aligned annotation in the header. */
  meta?: ReactNode;
  caption: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <figure
      className={cn(
        "plate relative min-w-0 rounded-[1.25rem] border border-violet/25 bg-[color-mix(in_oklab,var(--surface)_78%,transparent)] shadow-[inset_0_1px_0_rgb(255_255_255/0.05),0_40px_90px_-50px_color-mix(in_oklab,var(--violet)_55%,transparent)]",
        className,
      )}
    >
      <CropMarks />
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-violet/15 px-4 py-3 sm:px-6">
        <p className="flex items-baseline gap-3">
          <span className="font-mono text-[0.7rem] tracking-[0.18em] text-violet uppercase">Fig. {fig}</span>
          <span className="text-sm font-medium text-foreground">{title}</span>
        </p>
        {meta ? <span className="label-mono text-[0.62rem]">{meta}</span> : null}
      </div>
      <div className={cn("relative px-3 py-4 sm:px-6 sm:py-6", bodyClassName)}>{children}</div>
      <figcaption className="border-t border-violet/15 px-4 py-3 font-mono text-[0.7rem] leading-relaxed text-muted-foreground sm:px-6">
        {caption}
      </figcaption>
    </figure>
  );
}

/** Four L-shaped registration marks just outside the plate's corners. */
export function CropMarks({ className }: { className?: string }) {
  const corner = "pointer-events-none absolute size-3 border-violet/60";
  return (
    <span aria-hidden className={cn("contents", className)}>
      <span className={cn(corner, "-top-1.5 -left-1.5 border-t border-l")} />
      <span className={cn(corner, "-top-1.5 -right-1.5 border-t border-r")} />
      <span className={cn(corner, "-bottom-1.5 -left-1.5 border-b border-l")} />
      <span className={cn(corner, "-right-1.5 -bottom-1.5 border-r border-b")} />
    </span>
  );
}

/** Segmented two-state toggle (aria-pressed buttons in a labelled group). */
export function ModeToggle<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("inline-flex rounded-full border border-violet/30 bg-background/60 p-1", className)}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            data-cursor="link"
            onClick={() => onChange(o.value)}
            className={cn(
              "min-h-10 rounded-full px-4 font-mono text-[0.68rem] tracking-[0.12em] uppercase transition-colors duration-300",
              on ? "bg-violet text-background" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
