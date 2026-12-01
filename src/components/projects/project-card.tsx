"use client";

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, PointerEvent } from "react";
import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { ProjectVisual } from "@/components/projects/visuals";
import { ProjectStatusPill } from "@/components/projects/status-badge";
import { categoryLabels, type Project } from "@/content";
import { mediaFor, mediaLabel } from "@/components/projects/case-study/edition";
import { useCapabilities } from "@/lib/hooks/use-capabilities";
import { cn } from "@/lib/utils";

/** Maximum tilt in degrees on either axis. */
const MAX_TILT = 6;
const TILT_SPRING = { stiffness: 210, damping: 22, mass: 0.6 } as const;

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Project card: one `<Link>` wrapping the whole card (no nested interactive elements).
 *
 * - `feature` shows the project's cover (artwork or a real capture, labelled) or, until media
 *   exists, its illustrative visual, under layered type: a giant outlined index numeral behind
 *   a grotesk title.
 * - `compact` replaces the media with a typographic accent panel (outlined index numeral).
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
        data-cursor="view"
        data-cursor-label="Open"
        style={accentStyle}
        className={cn(
          "group/card relative flex h-full flex-col overflow-hidden rounded-2xl border border-hairline bg-card/70",
          "transition-[border-color,background-color,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
          "hover:border-foreground/20 hover:bg-card hover:shadow-[0_30px_80px_-40px_color-mix(in_oklab,var(--project-accent)_45%,transparent)] focus-visible:rounded-2xl",
        )}
      >
        {/* Accent hairline along the top edge; extends on hover / focus. */}
        <span
          aria-hidden
          className="absolute inset-x-0 top-0 z-10 h-px origin-left scale-x-[0.18] bg-[var(--project-accent)] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/card:scale-x-100 group-focus-visible/card:scale-x-100"
        />

        {compact ? <AccentPanel project={project} num={num} /> : <Thumbnail project={project} />}

        <div className={cn("relative flex flex-1 flex-col overflow-hidden", compact ? "gap-3 p-5 md:p-6" : "gap-4 p-6 md:p-7")}>
          {!compact ? (
            <span
              aria-hidden
              className="display-grotesk text-outline pointer-events-none absolute -right-2 -top-3 select-none text-[6.5rem] leading-none opacity-50 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/card:-translate-x-2"
            >
              {num}
            </span>
          ) : null}
          <p className="label-mono relative flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-foreground/80">{num}</span>
            <span aria-hidden className="h-px w-4 bg-[var(--project-accent)]" />
            <span>{project.categories.map((c) => categoryLabels[c]).join(" / ")}</span>
            <span aria-hidden>·</span>
            <span>{project.year}</span>
          </p>

          <h3
            id={titleId}
            className={cn(
              "relative text-foreground",
              compact ? "display text-[clamp(1.9rem,3vw,2.4rem)]" : "display-grotesk text-[clamp(1.55rem,2.4vw,2.1rem)] leading-[0.95]",
            )}
          >
            {project.title}
          </h3>

          <p id={`${titleId}-desc`} className="relative text-sm leading-relaxed text-ink-soft md:text-[0.95rem]">
            {project.tagline}
            <span className="sr-only">. Status: {project.status.label}.</span>
          </p>

          <div className="relative mt-auto flex items-end justify-between gap-4 pt-3">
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

/**
 * Feature media: the cover if one exists, otherwise the illustrative visual
 * (`interactive={false}`: the whole card is one link, so no nested buttons).
 * A small tag says what the image is.
 */
function Thumbnail({ project }: { project: Project }) {
  const cover = mediaFor(project.slug).cover;
  return (
    <div
      aria-hidden
      className="relative aspect-[16/10] overflow-hidden border-b border-hairline bg-surface/60"
      style={{
        backgroundImage:
          "radial-gradient(110% 80% at 50% 0%, color-mix(in oklab, var(--project-accent) 14%, transparent), transparent 70%)",
      }}
    >
      <div className="pointer-events-none absolute inset-0 transition-transform duration-[1.1s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/card:scale-[1.04]">
        {cover ? (
          <Image
            src={cover.src}
            alt=""
            fill
            sizes="(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 92vw"
            placeholder={cover.blurDataURL ? "blur" : "empty"}
            blurDataURL={cover.blurDataURL}
            className="object-cover"
          />
        ) : (
          <ProjectVisual visual={project.visual} accent={project.accent} interactive={false} className="h-full w-full" />
        )}
      </div>
      <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-card/80 to-transparent" />
      {cover ? (
        <span className="absolute bottom-3 left-3 rounded-full border border-hairline bg-background/70 px-2 py-0.5 font-mono text-[0.56rem] uppercase tracking-[0.16em] text-muted-foreground backdrop-blur">
          {mediaLabel(cover)}
        </span>
      ) : null}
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
        className="display-grotesk absolute -bottom-5 right-4 select-none text-[7.5rem] leading-none text-transparent transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/card:-translate-y-2"
        style={{ WebkitTextStroke: "1px color-mix(in oklab, var(--project-accent) 70%, var(--foreground))" }}
      >
        {num}
      </span>
    </div>
  );
}
