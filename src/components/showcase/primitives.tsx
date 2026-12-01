"use client";

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ArrowRight, Award } from "lucide-react";
import { AskKaiButton } from "@/components/kai/ask-kai-button";
import { categoryLabels, statusLabels, type FeatureStatus, type MediaAsset, type Project } from "@/content";
import { cn } from "@/lib/utils";
import { STATUS_ORDER, countByStatus, mediaLabel } from "./utils";

/* -------------------------------------------------------------------------- */
/*  Panel shell                                                                */
/* -------------------------------------------------------------------------- */

/**
 * One full-viewport "frame" of the showcase. In horizontal mode it is exactly one stage
 * wide (`--sw`, measured by the scroll hook) and one viewport tall; stacked it is a
 * generously padded block. `overflow-clip` (not hidden) so focusing a link inside never
 * scrolls the panel itself.
 */
export function Panel({
  id,
  labelledBy,
  label,
  horizontal,
  wide = false,
  className,
  style,
  backdrop,
  children,
}: {
  id: string;
  labelledBy: string;
  /** Short name shown in the progress HUD while this panel is on stage. */
  label: string;
  horizontal: boolean;
  /** Let the panel grow wider than one stage (closing rail). */
  wide?: boolean;
  className?: string;
  style?: CSSProperties;
  backdrop?: ReactNode;
  children: ReactNode;
}) {
  return (
    <article
      id={id}
      data-panel
      data-panel-label={label}
      aria-labelledby={labelledBy}
      style={style}
      className={cn(
        "relative isolate overflow-clip",
        horizontal
          ? cn("h-svh shrink-0", wide ? "w-max min-w-[var(--sw,100vw)]" : "w-[var(--sw,100vw)]")
          : "w-full border-t border-hairline",
        className,
      )}
    >
      {backdrop ? (
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          {backdrop}
        </div>
      ) : null}
      <div
        className={cn(
          "relative h-full",
          horizontal ? "px-10 pb-[5.5rem] pt-[5.75rem] xl:px-14" : "container-wide py-20 md:py-28",
        )}
      >
        {children}
      </div>
    </article>
  );
}

/** Accent atmosphere: two soft radial lights in the project colour. Decorative. */
export function AccentLight({ accent, x = "70%", y = "40%", strength = 18 }: { accent: string; x?: string; y?: string; strength?: number }) {
  return (
    <div
      className="absolute inset-0"
      style={{
        background: `radial-gradient(55% 60% at ${x} ${y}, color-mix(in oklab, ${accent} ${strength}%, transparent), transparent 70%), radial-gradient(40% 45% at 12% 92%, color-mix(in oklab, var(--cobalt) 10%, transparent), transparent 70%)`,
      }}
    />
  );
}

/** Huge outlined numeral used as a typographic layer behind a composition. */
export function GhostNumber({ num, className, depth }: { num: string; className?: string; depth?: number }) {
  return (
    <span
      aria-hidden
      data-depth={depth}
      className={cn(
        "display-grotesk pointer-events-none absolute select-none leading-none text-transparent",
        className,
      )}
      style={{ WebkitTextStroke: "1px color-mix(in oklab, var(--foreground) 12%, transparent)" }}
    >
      {num}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Typography & metadata                                                      */
/* -------------------------------------------------------------------------- */

export function Kicker({ project, num, className }: { project: Project; num: string; className?: string }) {
  return (
    <p className={cn("label-mono flex flex-wrap items-center gap-x-3 gap-y-1", className)}>
      <span className="flex items-center gap-2 text-foreground">
        <span aria-hidden className="size-1.5 rounded-full" style={{ backgroundColor: project.accent }} />
        <span className="sr-only">Project </span>
        {num}
      </span>
      <span aria-hidden className="h-px w-6 bg-hairline" />
      <span>{project.categories.map((c) => categoryLabels[c]).join(" / ")}</span>
      <span aria-hidden>·</span>
      <span>{project.year}</span>
    </p>
  );
}

const SWATCH: Record<FeatureStatus, string> = {
  implemented: "bg-success",
  simulated: "bg-warning",
  prototype: "bg-signal-2",
  planned: "bg-planned",
};

/**
 * Honest-at-a-glance feature ledger: segmented bar + counts per status, computed from
 * `project.features`. Implemented / simulated / planned always show (a zero is information);
 * prototype only when present.
 */
export function FeatureStrip({ project, className }: { project: Project; className?: string }) {
  const counts = countByStatus(project.features);
  const total = project.features.length;
  if (total === 0) return null;
  const shown = STATUS_ORDER.filter((s) => s !== "prototype" || counts[s] > 0);
  const summary = shown.map((s) => `${counts[s]} ${statusLabels[s].label.toLowerCase()}`).join(", ");

  return (
    <div className={cn("min-w-0", className)} data-testid="feature-strip">
      <p className="sr-only">
        Feature status: {summary}, out of {total} listed features.
      </p>
      <div aria-hidden className="flex items-center justify-between gap-3">
        <span className="label-mono text-[0.62rem]">Features · {String(total).padStart(2, "0")}</span>
      </div>
      <div aria-hidden className="mt-2 flex h-1 w-full gap-[3px] overflow-hidden rounded-full">
        {STATUS_ORDER.filter((s) => counts[s] > 0).map((s) => (
          <span key={s} className={cn("h-full rounded-full", SWATCH[s])} style={{ flexGrow: counts[s], flexBasis: 0 }} />
        ))}
      </div>
      <ul aria-hidden className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[0.68rem] text-muted-foreground">
        {shown.map((s) => (
          <li key={s} className="flex items-center gap-1.5" title={statusLabels[s].description}>
            <span
              className={cn(
                "size-1.5 rounded-full",
                s === "planned" ? "border border-dashed border-planned bg-transparent" : SWATCH[s],
                counts[s] === 0 && "opacity-30",
              )}
            />
            <span className={cn("tabular-nums", counts[s] > 0 ? "text-foreground" : "")}>{String(counts[s]).padStart(2, "0")}</span>
            <span>{statusLabels[s].label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function StackChips({ items, className, label = "Key stack" }: { items: string[]; className?: string; label?: string }) {
  if (items.length === 0) return null;
  return (
    <div className={cn("min-w-0", className)}>
      <p className="sr-only">{label}:</p>
      <ul aria-label={label} className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <li
            key={item}
            className="rounded-full border border-hairline bg-background/40 px-2.5 py-1 font-mono text-[0.66rem] leading-none text-ink-soft"
          >
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Amber recognition badge. Recognition in content is owner-reported, so it says so. */
export function RecognitionBadge({ text, className }: { text: string; className?: string }) {
  return (
    <div
      className={cn(
        "flex max-w-md items-center gap-3 rounded-2xl border border-warm/30 bg-warm/[0.07] py-2.5 pl-2.5 pr-4",
        className,
      )}
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-full border border-warm/40 bg-warm/10 text-warm">
        <Award className="size-4" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="label-mono block text-[0.6rem] text-warm">Recognition · owner-reported</span>
        <span className="mt-0.5 block text-[0.82rem] leading-snug text-foreground">{text}</span>
      </span>
    </div>
  );
}

export function Ctas({ project, className }: { project: Project; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-3", className)}>
      <Link
        href={`/projects/${project.slug}`}
        data-cursor="view"
        data-cursor-label="Case study"
        className="group/cta inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-foreground/85"
      >
        Read case study
        <span className="sr-only">: {project.title}</span>
        <ArrowRight
          aria-hidden
          className="size-4 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/cta:translate-x-1"
        />
      </Link>
      <AskKaiButton projectSlug={project.slug} projectTitle={project.title} className="bg-background/40 backdrop-blur-sm" />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Media                                                                      */
/* -------------------------------------------------------------------------- */

/** Tiny provenance chip ("Live capture · host", "Illustration", "Illustrative"). */
export function MediaTag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-foreground/15 bg-background/70 px-2 py-1 font-mono text-[0.58rem] uppercase leading-none tracking-[0.16em] text-foreground/80 backdrop-blur-sm",
        className,
      )}
    >
      {children}
    </span>
  );
}

/**
 * A project cover (artwork or capture) used as an atmospheric layer behind a composition.
 * Masked into the panel and labelled honestly from `asset.kind`.
 */
export function CoverLayer({ asset, className, depth }: { asset: MediaAsset; className?: string; depth?: number }) {
  return (
    <div data-depth={depth} className={cn("absolute inset-0", className)}>
      <Image
        src={asset.src}
        alt=""
        fill
        sizes="100vw"
        placeholder={asset.blurDataURL ? "blur" : "empty"}
        blurDataURL={asset.blurDataURL}
        className="object-cover opacity-[0.28] dark:opacity-[0.32]"
        style={{
          maskImage: "radial-gradient(75% 80% at 65% 45%, black 20%, transparent 80%)",
          WebkitMaskImage: "radial-gradient(75% 80% at 65% 45%, black 20%, transparent 80%)",
        }}
      />
      <MediaTag className="absolute right-6 top-24 hidden lg:inline-flex">{mediaLabel(asset)}</MediaTag>
    </div>
  );
}

/** A real capture inside a device frame (laptop or phone). */
export function DeviceShot({
  asset,
  device,
  className,
  sizes,
  depth,
}: {
  asset: MediaAsset;
  device: "laptop" | "phone";
  className?: string;
  sizes: string;
  depth?: number;
}) {
  const phone = device === "phone";
  return (
    <figure data-depth={depth} className={cn("relative", className)}>
      <div
        className={cn(
          "mat-brushed relative overflow-hidden shadow-[0_40px_90px_-40px_rgb(0_0_0/0.8)]",
          phone ? "rounded-[2rem] p-1.5" : "rounded-t-2xl p-2 pb-2.5",
        )}
      >
        <div className={cn("relative overflow-hidden bg-background", phone ? "rounded-[1.6rem]" : "rounded-lg")}>
          <Image
            src={asset.src}
            alt={asset.alt}
            width={asset.width}
            height={asset.height}
            sizes={sizes}
            placeholder={asset.blurDataURL ? "blur" : "empty"}
            blurDataURL={asset.blurDataURL}
            className="h-auto w-full"
          />
        </div>
      </div>
      {!phone ? <div aria-hidden className="mat-brushed mx-[-4%] h-3 rounded-b-xl" /> : null}
      <figcaption className="mt-2">
        <MediaTag>{mediaLabel(asset)}</MediaTag>
      </figcaption>
    </figure>
  );
}
