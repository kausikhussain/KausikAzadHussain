import { statusLabels, type FeatureStatus, type Project } from "@/content";
import { cn } from "@/lib/utils";

/**
 * Status vocabulary shared by every place features or projects are listed.
 * Colour is never the only signal: each status also has a distinct glyph
 * (solid dot, half dot, ring with core, dashed ring) and a text label.
 */
const FEATURE_TONE: Record<FeatureStatus, { text: string; border: string; bg: string; dot: string }> = {
  implemented: {
    text: "text-success",
    border: "border-success/35",
    bg: "bg-success/[0.07]",
    dot: "bg-success",
  },
  simulated: {
    text: "text-warning",
    border: "border-warning/35",
    bg: "bg-warning/[0.07]",
    dot: "bg-warning",
  },
  prototype: {
    text: "text-signal",
    border: "border-signal-2/40",
    bg: "bg-signal-2/[0.08]",
    dot: "bg-signal-2",
  },
  planned: {
    text: "text-planned",
    border: "border-planned/40 border-dashed",
    bg: "bg-transparent",
    dot: "bg-planned",
  },
};

/** Small glyph that differs per status so the badge does not rely on colour alone. */
function StatusGlyph({ status, className }: { status: FeatureStatus; className?: string }) {
  const tone = FEATURE_TONE[status];
  switch (status) {
    case "implemented":
      return <span aria-hidden className={cn("size-1.5 rounded-full", tone.dot, className)} />;
    case "simulated":
      // Half-filled dot: "works, but on synthetic data".
      return (
        <span
          aria-hidden
          className={cn("size-2 rounded-full border border-warning", className)}
          style={{ background: "linear-gradient(90deg, var(--warning) 50%, transparent 50%)" }}
        />
      );
    case "prototype":
      return (
        <span aria-hidden className={cn("grid size-2 place-items-center rounded-full border border-signal-2", className)}>
          <span className="size-0.5 rounded-full bg-signal-2" />
        </span>
      );
    case "planned":
      return <span aria-hidden className={cn("size-2 rounded-full border border-dashed border-planned", className)} />;
  }
}

/**
 * Feature-level status badge (implemented / simulated / prototype / planned).
 * The visible label comes from `statusLabels`; the description is exposed as a tooltip
 * and to assistive tech via a visually hidden suffix.
 */
export function StatusBadge({ status, className }: { status: FeatureStatus; className?: string }) {
  const tone = FEATURE_TONE[status];
  const meta = statusLabels[status];
  return (
    <span
      data-status={status}
      title={meta.description}
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border px-2.5 font-mono text-[0.66rem] font-medium uppercase tracking-[0.14em]",
        tone.text,
        tone.border,
        tone.bg,
        className,
      )}
    >
      <StatusGlyph status={status} />
      <span>{meta.label}</span>
      <span className="sr-only">: {meta.description}</span>
    </span>
  );
}

type ProjectTone = Project["status"]["tone"];

const PROJECT_TONE: Record<ProjectTone, { text: string; border: string; dot: string; pulse: boolean }> = {
  live: { text: "text-success", border: "border-success/35", dot: "bg-success", pulse: true },
  active: { text: "text-signal", border: "border-signal/35", dot: "bg-signal", pulse: true },
  prototype: { text: "text-signal", border: "border-signal-2/40", dot: "bg-signal-2", pulse: false },
  research: { text: "text-planned", border: "border-planned/40", dot: "bg-planned", pulse: false },
  archived: { text: "text-muted-foreground", border: "border-hairline", dot: "bg-muted-foreground", pulse: false },
};

/**
 * Project-level status pill, e.g. "Live", "Prototype · team fork", "Unpublished manuscript".
 * Live / active projects get a softly pulsing dot (static with reduced motion via global CSS).
 */
export function ProjectStatusPill({ project, className }: { project: Project; className?: string }) {
  const tone = PROJECT_TONE[project.status.tone];
  return (
    <span
      data-tone={project.status.tone}
      className={cn(
        "inline-flex min-h-6 max-w-full items-center gap-2 rounded-full border bg-background/40 px-2.5 py-0.5 font-mono text-[0.68rem] leading-tight tracking-[0.06em]",
        tone.text,
        tone.border,
        className,
      )}
    >
      <span aria-hidden className="relative flex size-1.5 shrink-0">
        {tone.pulse ? (
          <span className="absolute inset-0 scale-[2.4] rounded-full bg-current/25 animate-pulse-soft" />
        ) : null}
        <span className={cn("relative size-1.5 rounded-full", tone.dot)} />
      </span>
      <span className="sr-only">Project status: </span>
      <span>{project.status.label}</span>
    </span>
  );
}
