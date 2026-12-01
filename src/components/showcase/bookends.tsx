"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { ProjectCard } from "@/components/projects/project-card";
import { StatusBadge } from "@/components/projects/status-badge";
import { categoryLabels, type Project } from "@/content";
import { cn } from "@/lib/utils";
import { GhostNumber, Panel } from "./primitives";
import { STATUS_ORDER, pad } from "./utils";

/* ========================================================================== */
/*  Opening panel — "SELECTED WORK"                                            */
/* ========================================================================== */

export function OpeningPanel({
  featured,
  horizontal,
  headingId,
  sectionIndex,
}: {
  featured: Project[];
  horizontal: boolean;
  headingId: string;
  sectionIndex: string;
}) {
  return (
    <Panel
      id="showcase-intro"
      labelledBy={headingId}
      label="Selected work"
      horizontal={horizontal}
      backdrop={
        <>
          <div className="atmosphere absolute inset-0" style={{ "--x": "72%", "--y": "38%" } as CSSProperties} />
          <div
            className="hairline-grid absolute inset-0 opacity-60"
            style={{ maskImage: "radial-gradient(70% 70% at 70% 40%, black, transparent 80%)" }}
          />
          <GhostNumber num={sectionIndex} depth={0.5} className="-right-[0.05em] -top-[0.08em] text-[clamp(12rem,40vw,44rem)]" />
        </>
      }
    >
      <div className="grid h-full min-h-0 gap-10 lg:grid-cols-12 lg:grid-rows-[auto_minmax(0,1fr)_auto] lg:gap-x-10 lg:gap-y-6">
        <p className="label-mono flex items-center gap-3 lg:col-span-12">
          <span className="text-signal">{sectionIndex}</span>
          <span aria-hidden className="h-px w-8 bg-hairline" />
          <span>Projects</span>
        </p>

        <div className="relative min-w-0 lg:col-span-12 lg:self-center">
          {/* Ghost echo behind the headline (depth layer). */}
          <p
            aria-hidden
            data-depth="0.28"
            className="display-grotesk text-outline pointer-events-none absolute left-[0.06em] top-[0.08em] select-none text-[clamp(2.9rem,13.4vw,5.5rem)] md:text-[clamp(4rem,13vw,8rem)] lg:text-[clamp(5rem,min(12.5vw,21vh),12rem)]"
          >
            <span className="block">Selected</span>
            <span className="block lg:pl-[16%]">Work</span>
          </p>
          <h2
            id={headingId}
            className="display-grotesk relative text-[clamp(2.9rem,13.4vw,5.5rem)] text-foreground md:text-[clamp(4rem,13vw,8rem)] lg:text-[clamp(5rem,min(12.5vw,21vh),12rem)]"
          >
            <span className="block">Selected</span>
            <span className="text-metal block lg:pl-[16%]">Work</span>
          </h2>
        </div>

        <div className="flex min-w-0 items-end gap-5 lg:col-span-3">
          <p className="display text-[clamp(4.5rem,9vw,7.5rem)] leading-[0.8] text-foreground">{pad(featured.length)}</p>
          <p className="label-mono pb-1 leading-relaxed">
            Featured
            <br />
            builds
          </p>
        </div>

        <div className="min-w-0 lg:col-span-5">
          <p className="max-w-md text-[0.95rem] leading-relaxed text-ink-soft">
            Every feature in every build carries an honest label, and team work is credited as team work.
            Features are labelled:
          </p>
          <ul aria-label="Feature status labels" className="mt-3 flex flex-wrap gap-2">
            {STATUS_ORDER.map((s) => (
              <li key={s}>
                <StatusBadge status={s} />
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0 lg:col-span-4">
          <ol aria-label="Featured projects index" className="divide-y divide-hairline border-y border-hairline">
            {featured.map((p, i) => (
              <li key={p.slug} className="flex items-baseline gap-3 py-1.5">
                <span className="font-mono text-[0.66rem] tabular-nums text-muted-foreground">{pad(i + 1)}</span>
                <span className="text-[0.9rem] font-medium text-foreground">{p.title}</span>
                <span className="ml-auto truncate font-mono text-[0.6rem] uppercase tracking-[0.14em] text-muted-foreground">
                  {p.categories.slice(0, 2).map((c) => categoryLabels[c]).join(" / ")}
                </span>
              </li>
            ))}
          </ol>
          {horizontal ? (
            <p aria-hidden className="label-mono mt-4 flex items-center gap-2 text-foreground/80">
              Scroll to travel
              <ArrowRight className="size-3.5 animate-pulse-soft" />
            </p>
          ) : null}
        </div>
      </div>
    </Panel>
  );
}

/* ========================================================================== */
/*  Closing panel — "More work" rail                                           */
/* ========================================================================== */

export function MoreWorkPanel({
  rest,
  startIndex,
  horizontal,
}: {
  rest: Project[];
  /** Number of featured projects; card numbering continues after them. */
  startIndex: number;
  horizontal: boolean;
}) {
  const headingId = "more-work-title";
  return (
    <Panel
      id="showcase-more"
      labelledBy={headingId}
      label="More work"
      horizontal={horizontal}
      wide
      backdrop={
        <>
          <div className="atmosphere absolute inset-0" style={{ "--x": "30%", "--y": "70%" } as CSSProperties} />
          <div className="hairline-grid absolute inset-0 opacity-40" style={{ maskImage: "linear-gradient(to right, transparent, black 30%, black 70%, transparent)" }} />
        </>
      }
    >
      <div className={cn(horizontal ? "flex h-full items-center gap-14 pr-6" : "grid gap-10")}>
        <header className={cn("flex min-w-0 flex-col gap-6", horizontal && "w-[24rem] shrink-0")}>
          <p className="label-mono flex items-center gap-3">
            <span className="text-signal">
              {pad(startIndex + 1)}–{pad(startIndex + rest.length)}
            </span>
            <span aria-hidden className="h-px w-6 bg-hairline" />
            <span>{pad(rest.length)} more projects</span>
          </p>
          <h3 id={headingId} className="display text-[clamp(3rem,12vw,5rem)] leading-[0.9] text-foreground lg:text-[clamp(4rem,6vw,6.5rem)]">
            More <em className="italic text-ink-soft">work</em>
          </h3>
          <p className="max-w-sm text-[0.95rem] leading-relaxed text-ink-soft">
            The rest of the archive, each project carrying the same status labels as the work above.
          </p>
          <Link
            href="/projects"
            data-cursor="link"
            className="group/all inline-flex h-12 items-center gap-2 self-start rounded-full border border-foreground/25 bg-background/50 px-6 text-sm font-medium text-foreground transition-colors hover:border-foreground hover:bg-foreground hover:text-background"
          >
            All projects &amp; filters
            <ArrowUpRight
              aria-hidden
              className="size-4 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/all:-translate-y-0.5 group-hover/all:translate-x-0.5"
            />
          </Link>
        </header>

        <ul
          aria-label="More projects"
          className={cn(horizontal ? "flex items-center gap-5" : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3")}
        >
          {rest.map((project, i) => (
            <li
              key={project.slug}
              data-depth={horizontal ? (i % 2 ? 0.05 : 0.12) : undefined}
              className={cn(horizontal ? cn("w-[clamp(17rem,20vw,20rem)] shrink-0", i % 2 ? "mt-28" : "-mt-16") : "h-full")}
            >
              <ProjectCard project={project} index={startIndex + i} variant="compact" />
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

/* ========================================================================== */
/*  Progress HUD (horizontal mode only)                                        */
/* ========================================================================== */

/**
 * Pinned corner HUD: 01–05 jump buttons, the name of the panel on stage and a scrub bar.
 * State is written imperatively by `useShowcaseScroll` (data-active / aria-current /
 * textContent / transform) so scrolling never re-renders React.
 */
export function ShowcaseProgress({
  featured,
  sectionIndex,
  onSelect,
}: {
  featured: Project[];
  sectionIndex: string;
  onSelect: (panelIndex: number) => void;
}) {
  return (
    <nav
      aria-label="Featured projects"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center px-10 pb-5"
    >
      <div className="mat-frost pointer-events-auto flex items-center gap-1 rounded-full py-1 pl-4 pr-4">
        <span className="label-mono mr-2 hidden text-[0.6rem] xl:inline">
          <span className="text-signal">{sectionIndex}</span> / Work
        </span>
        <ol className="flex items-center">
          {featured.map((p, i) => (
            <li key={p.slug}>
              <button
                type="button"
                data-progress-tick={i + 1}
                data-active="false"
                onClick={() => onSelect(i + 1)}
                className="group/tick relative grid h-10 min-w-10 place-items-center rounded-full px-2 font-mono text-[0.68rem] tabular-nums text-muted-foreground transition-colors hover:text-foreground data-[active=true]:text-foreground"
              >
                <span className="sr-only">Show project </span>
                {pad(i + 1)}
                <span className="sr-only">: {p.title}</span>
                <span
                  aria-hidden
                  className="absolute bottom-1.5 left-1/2 h-px w-4 -translate-x-1/2 scale-x-0 bg-signal transition-transform duration-500 group-data-[active=true]/tick:scale-x-100"
                />
              </button>
            </li>
          ))}
        </ol>
        <span aria-hidden className="ml-3 flex items-center gap-4 border-l border-hairline pl-4">
          <span data-progress-label className="label-mono min-w-[8.5rem] truncate text-[0.6rem] text-foreground/85">
            Selected work
          </span>
          <span className="relative h-px w-28 overflow-hidden bg-foreground/15">
            {/* Inline transform only: Tailwind's scale-x-* uses the CSS `scale` property, which would multiply with it. */}
            <span data-progress-bar className="absolute inset-0 origin-left bg-signal" style={{ transform: "scaleX(0)" }} />
          </span>
        </span>
      </div>
    </nav>
  );
}
