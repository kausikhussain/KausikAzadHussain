"use client";

import Link from "next/link";
import type { CSSProperties, PointerEvent } from "react";
import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { ProjectVisual } from "@/components/projects/visuals";
import { ProjectStatusPill } from "@/components/projects/status-badge";
import { categoryLabels, type Project } from "@/content";
import { useCapabilities } from "@/lib/hooks/use-capabilities";
import { cn } from "@/lib/utils";

/** Maximum tilt in degrees on either axis. */
const MAX_TILT = 6;
const TILT_SPRING = { stiffness: 210, damping: 22, mass: 0.6 } as const;

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Project card: one `<Link>` wrapping the whole card (no nested interactive elements).
 *
 * - `feature` shows the project's illustrative visual as a thumbnail.
 * - `compact` replaces it with a typographic accent panel (outlined index numeral).
 *
 * A pointer-following 3D tilt (spring-smoothed, max ~6°) runs only on fine pointers
 * and never with reduced motion. Until capabilities resolve the card is static.
 */
export function ProjectCard({
  project,
  index,
  variant = "feature",
}: {
  project: Project;
  index: number;
  variant?: "feature" | "compact";
}) {
  const caps = useCapabilities();
  const tilt = caps.ready && !caps.reducedMotion && !caps.coarsePointer;

  // Pointer position within the card, normalised to -0.5 … 0.5.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [MAX_TILT, -MAX_TILT]), TILT_SPRING);
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-MAX_TILT, MAX_TILT]), TILT_SPRING);
  const glareX = useTransform(px, [-0.5, 0.5], ["0%", "100%"]);
  const glareY = useTransform(py, [-0.5, 0.5], ["0%", "100%"]);
  const glare = useMotionTemplate`radial-gradient(520px circle at ${glareX} ${glareY}, color-mix(in oklab, var(--foreground) 7%, transparent), transparent 62%)`;

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!tilt || e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - rect.left) / rect.width - 0.5);
    py.set((e.clientY - rect.top) / rect.height - 0.5);
  };
  const onPointerLeave = () => {
    px.set(0);
    py.set(0);
  };

  const num = pad(index + 1);
  const titleId = `card-${project.slug}-title`;
  const compact = variant === "compact";
  const accentStyle = { "--project-accent": project.accent } as CSSProperties;

  return (
    <motion.div
      className="h-full [transform-style:preserve-3d]"
      style={tilt ? { rotateX, rotateY, transformPerspective: 1100 } : undefined}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <Link
        href={`/projects/${project.slug}`}
        aria-labelledby={titleId}
        aria-describedby={`${titleId}-desc`}
        style={accentStyle}
        className={cn(
          "group/card relative flex h-full flex-col overflow-hidden rounded-2xl border border-hairline bg-card/70",
          "transition-[border-color,background-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
          "hover:border-foreground/20 hover:bg-card focus-visible:rounded-2xl",
        )}
      >
        {/* Accent hairline along the top edge; extends on hover / focus. */}
        <span
          aria-hidden
          className="absolute inset-x-0 top-0 z-10 h-px origin-left scale-x-[0.18] bg-[var(--project-accent)] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/card:scale-x-100 group-focus-visible/card:scale-x-100"
        />

        {compact ? <AccentPanel project={project} num={num} /> : <Thumbnail project={project} num={num} />}

        <div className={cn("flex flex-1 flex-col", compact ? "gap-3 p-5 md:p-6" : "gap-4 p-6 md:p-7")}>
          <p className="label-mono flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-foreground/80">{num}</span>
            <span aria-hidden className="h-px w-4 bg-hairline" />
            <span>{project.categories.map((c) => categoryLabels[c]).join(" / ")}</span>
            <span aria-hidden>·</span>
            <span>{project.year}</span>
          </p>

          <h3
            id={titleId}
            className={cn(
              "display text-foreground",
              compact ? "text-[clamp(1.9rem,3vw,2.4rem)]" : "text-[clamp(2.2rem,4vw,3.1rem)]",
            )}
          >
            {project.title}
          </h3>

          <p id={`${titleId}-desc`} className="text-sm leading-relaxed text-ink-soft md:text-[0.95rem]">
            {project.tagline}
            <span className="sr-only">. Status: {project.status.label}.</span>
          </p>

          <div className="mt-auto flex items-end justify-between gap-4 pt-3">
            <ProjectStatusPill project={project} />
            <span
              aria-hidden
              className="grid size-10 shrink-0 place-items-center rounded-full border border-hairline text-foreground transition-[background-color,color,border-color] duration-500 group-hover/card:border-foreground group-hover/card:bg-foreground group-hover/card:text-background"
            >
              <ArrowUpRight className="size-4 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/card:-translate-y-0.5 group-hover/card:translate-x-0.5" />
            </span>
          </div>
        </div>

        {tilt ? (
          <motion.span
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover/card:opacity-100"
            style={{ backgroundImage: glare }}
          />
        ) : null}
      </Link>
    </motion.div>
  );
}

/** Feature thumbnail: the project's illustrative visual in a hairline frame. */
function Thumbnail({ project, num }: { project: Project; num: string }) {
  return (
    <div
      aria-hidden
      className="relative aspect-[16/10] overflow-hidden border-b border-hairline bg-surface/60"
      style={{
        backgroundImage:
          "radial-gradient(110% 80% at 50% 0%, color-mix(in oklab, var(--project-accent) 14%, transparent), transparent 70%)",
      }}
    >
      <div className="pointer-events-none absolute inset-0 transition-transform duration-[1.1s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/card:scale-[1.035]">
        <ProjectVisual visual={project.visual} accent={project.accent} className="h-full w-full" />
      </div>
      <span className="label-mono pointer-events-none absolute left-4 top-3.5 text-[0.62rem] text-foreground/70">
        Fig. {num}
      </span>
      <span className="label-mono pointer-events-none absolute right-4 top-3.5 text-[0.62rem] text-foreground/70">
        Illustrative
      </span>
    </div>
  );
}

/** Compact variant: a typographic panel instead of a visual. Decorative only. */
function AccentPanel({ project, num }: { project: Project; num: string }) {
  return (
    <div aria-hidden className="relative h-32 overflow-hidden border-b border-hairline bg-surface/50 md:h-36">
      <div
        className="hairline-grid absolute inset-0 opacity-60"
        style={{ maskImage: "linear-gradient(to bottom, black, transparent 85%)" }}
      />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(80% 120% at 100% 100%, color-mix(in oklab, var(--project-accent) 18%, transparent), transparent 65%)",
        }}
      />
      <span className="absolute left-5 top-4 flex items-center gap-2">
        <span className="size-1.5 rounded-full bg-[var(--project-accent)]" />
        <span className="label-mono text-[0.62rem]">{project.status.tone}</span>
      </span>
      <span
        className="display absolute -bottom-6 right-4 select-none text-[8.5rem] leading-none text-transparent transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/card:-translate-y-2"
        style={{ WebkitTextStroke: "1px color-mix(in oklab, var(--project-accent) 70%, var(--foreground))" }}
      >
        {num}
      </span>
    </div>
  );
}
