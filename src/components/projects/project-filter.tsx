"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useMemo, useState, type CSSProperties, type PointerEvent } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, useMotionValue, useSpring } from "motion/react";
import { ArrowUpRight, LayoutGrid, Rows3 } from "lucide-react";
import { ProjectCard } from "@/components/projects/project-card";
import { ProjectStatusPill } from "@/components/projects/status-badge";
import { ProjectVisual } from "@/components/projects/visuals";
import { mediaFor, mediaLabel } from "@/components/projects/case-study/edition";
import { EASE_OUT_EXPO } from "@/components/motion/reveal";
import { categoryLabels, type Project, type ProjectCategory } from "@/content";
import { useCapabilities } from "@/lib/hooks/use-capabilities";
import { cn } from "@/lib/utils";

type Filter = ProjectCategory | "all";
type Layout = "index" | "grid";

/** Category order follows `categoryLabels`, so the chip row is stable and content-driven. */
const CATEGORY_ORDER = Object.keys(categoryLabels) as ProjectCategory[];

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Client-side category filter and archive for /projects.
 *
 * - Chips live in a `role="group"`; each is a toggle button with `aria-pressed`.
 * - Two layouts: an editorial **index** (large rows; on fine pointers a preview of the project's
 *   cover or illustration follows the cursor) and a **grid** of `ProjectCard`s.
 * - Items re-flow with shared-layout animation. `MotionConfig reducedMotion="user"` drops the
 *   transforms for users who prefer reduced motion.
 * - A polite live region announces the result count after each change; an empty state offers a reset.
 */
export function ProjectFilter({ projects }: { projects: Project[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [layout, setLayout] = useState<Layout>("index");
  const groupLabelId = useId();

  const counts = useMemo(() => {
    const c = new Map<ProjectCategory, number>();
    for (const p of projects) for (const cat of p.categories) c.set(cat, (c.get(cat) ?? 0) + 1);
    return c;
  }, [projects]);

  const visible = useMemo(
    () => (filter === "all" ? projects : projects.filter((p) => p.categories.includes(filter))),
    [filter, projects],
  );

  // Original position in the full list, so numbers stay stable while filtering.
  const indexOf = useMemo(() => new Map(projects.map((p, i) => [p.slug, i])), [projects]);

  const chips: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: "All", count: projects.length },
    ...CATEGORY_ORDER.map((id) => ({ id, label: categoryLabels[id], count: counts.get(id) ?? 0 })),
  ];

  const activeLabel = filter === "all" ? "all categories" : categoryLabels[filter];

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex flex-col gap-10 md:gap-12">
        <div className="flex flex-col gap-5 border-y border-hairline py-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-col gap-3 md:flex-row md:items-center md:gap-6">
            <p id={groupLabelId} className="label-mono shrink-0">
              Filter by category
            </p>
            <div
              role="group"
              aria-labelledby={groupLabelId}
              className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden"
            >
              <LayoutGroup id="project-filter-chips">
                {chips.map((chip) => {
                  const active = chip.id === filter;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setFilter(chip.id)}
                      className={cn(
                        "relative inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 font-mono text-[0.72rem] uppercase tracking-[0.14em]",
                        "transition-colors duration-300",
                        active
                          ? "border-transparent text-background"
                          : "border-hairline text-muted-foreground hover:border-foreground/25 hover:text-foreground",
                      )}
                    >
                      {active ? (
                        <motion.span
                          layoutId="project-filter-active"
                          aria-hidden
                          className="absolute inset-0 rounded-full bg-foreground"
                          transition={{ type: "spring", stiffness: 380, damping: 34 }}
                        />
                      ) : null}
                      <span className="relative">{chip.label}</span>
                      <span className={cn("relative tabular-nums", active ? "text-background/70" : "text-muted-foreground/70")}>
                        <span className="sr-only">(</span>
                        {pad(chip.count)}
                        <span className="sr-only"> projects)</span>
                      </span>
                    </button>
                  );
                })}
              </LayoutGroup>
            </div>
          </div>
          <div role="group" aria-label="Layout" className="flex shrink-0 gap-1 self-start rounded-full border border-hairline p-1 lg:self-auto">
            {(
              [
                ["index", "Index", Rows3],
                ["grid", "Grid", LayoutGrid],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                aria-pressed={layout === id}
                onClick={() => setLayout(id)}
                className={cn(
                  "inline-flex h-8 items-center gap-2 rounded-full px-3.5 font-mono text-[0.66rem] uppercase tracking-[0.14em] transition-colors",
                  layout === id ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon aria-hidden className="size-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <p aria-live="polite" className="sr-only">
          {`Showing ${visible.length} ${visible.length === 1 ? "project" : "projects"} in ${activeLabel}.`}
        </p>

        {visible.length === 0 ? (
          <EmptyState label={activeLabel} onReset={() => setFilter("all")} />
        ) : layout === "grid" ? (
          <motion.ul layout aria-label={`Projects: ${activeLabel}`} className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6 xl:grid-cols-3">
            <AnimatePresence mode="popLayout" initial={false}>
              {visible.map((project) => (
                <motion.li
                  key={project.slug}
                  layout
                  initial={{ opacity: 0, y: 24, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.25 } }}
                  transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
                  className="h-full"
                >
                  <ProjectCard project={project} index={indexOf.get(project.slug) ?? 0} />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        ) : (
          <ArchiveIndex projects={visible} indexOf={indexOf} label={activeLabel} />
        )}
      </div>
    </MotionConfig>
  );
}

/**
 * Editorial index: one large row per project (a single link each). Fine pointers get a preview
 * plate that follows the cursor; touch devices get the preview inline in each row instead.
 */
function ArchiveIndex({
  projects,
  indexOf,
  label,
}: {
  projects: Project[];
  indexOf: Map<string, number>;
  label: string;
}) {
  const caps = useCapabilities();
  const follow = caps.ready && !caps.reducedMotion && !caps.coarsePointer;
  const inlineThumbs = caps.ready && (caps.coarsePointer || caps.compact);
  const [hovered, setHovered] = useState<Project | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 260, damping: 30, mass: 0.5 });
  const sy = useSpring(y, { stiffness: 260, damping: 30, mass: 0.5 });

  const onMove = (e: PointerEvent<HTMLUListElement>) => {
    if (!follow || e.pointerType !== "mouse") return;
    x.set(e.clientX);
    y.set(e.clientY);
  };

  return (
    <>
      <motion.ul
        layout
        aria-label={`Projects: ${label}`}
        onPointerMove={onMove}
        onPointerLeave={() => setHovered(null)}
        className="border-t border-hairline"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {projects.map((project) => (
            <motion.li
              key={project.slug}
              layout
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
              className="border-b border-hairline"
            >
              <ArchiveRow
                project={project}
                index={indexOf.get(project.slug) ?? 0}
                thumb={inlineThumbs}
                onEnter={() => setHovered(project)}
              />
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>

      {follow ? (
        <motion.div
          aria-hidden
          className="pointer-events-none fixed left-0 top-0 z-40 hidden lg:block"
          style={{ x: sx, y: sy }}
        >
          <AnimatePresence>
            {hovered ? (
              <motion.div
                key={hovered.slug}
                initial={{ opacity: 0, scale: 0.85, rotate: -3 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
                className="absolute left-8 top-0 w-[26rem] -translate-y-1/2"
                style={{ "--project-accent": hovered.accent } as CSSProperties}
              >
                <Preview project={hovered} />
              </motion.div>
            ) : null}
          </AnimatePresence>
        </motion.div>
      ) : null}
    </>
  );
}

function Preview({ project }: { project: Project }) {
  const cover = mediaFor(project.slug).cover;
  return (
    <div className="mat-frost overflow-hidden rounded-2xl p-1.5 shadow-[0_40px_100px_-30px_rgb(0_0_0/0.8)]">
      <div
        className="relative aspect-[16/10] overflow-hidden rounded-xl bg-background/80"
        style={{
          backgroundImage:
            "radial-gradient(100% 80% at 50% 0%, color-mix(in oklab, var(--project-accent) 18%, transparent), transparent 70%)",
        }}
      >
        {cover ? (
          <Image src={cover.src} alt="" fill sizes="26rem" className="object-cover" />
        ) : (
          <ProjectVisual visual={project.visual} accent={project.accent} interactive={false} tag={false} className="h-full w-full" />
        )}
        <span className="absolute bottom-2.5 left-2.5 rounded-full border border-hairline bg-background/75 px-2 py-0.5 font-mono text-[0.56rem] uppercase tracking-[0.16em] text-muted-foreground backdrop-blur">
          {cover ? mediaLabel(cover) : "Illustration"}
        </span>
      </div>
    </div>
  );
}

function ArchiveRow({
  project,
  index,
  thumb,
  onEnter,
}: {
  project: Project;
  index: number;
  thumb: boolean;
  onEnter: () => void;
}) {
  const titleId = `row-${project.slug}-title`;
  const cover = mediaFor(project.slug).cover;
  return (
    <Link
      href={`/projects/${project.slug}`}
      aria-labelledby={titleId}
      aria-describedby={`${titleId}-desc`}
      data-cursor="view"
      data-cursor-label="Open"
      onPointerEnter={onEnter}
      onFocus={onEnter}
      style={{ "--project-accent": project.accent } as CSSProperties}
      className="group/row relative block overflow-hidden py-6 md:py-8"
    >
      {/* Accent wash that sweeps in on hover / focus. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 origin-left scale-x-0 bg-[linear-gradient(90deg,color-mix(in_oklab,var(--project-accent)_12%,transparent),transparent_70%)] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/row:scale-x-100 group-focus-visible/row:scale-x-100"
      />
      {thumb ? (
        <span aria-hidden className="relative mb-5 block aspect-[16/9] overflow-hidden rounded-xl border border-hairline bg-surface/60">
          {cover ? (
            <Image src={cover.src} alt="" fill sizes="92vw" className="object-cover" />
          ) : (
            <ProjectVisual visual={project.visual} accent={project.accent} interactive={false} className="h-full w-full" />
          )}
        </span>
      ) : null}
      <span className="relative grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-start gap-x-4 gap-y-3 md:grid-cols-[4rem_minmax(0,1fr)_14rem_auto] md:items-center md:gap-x-8">
        <span className="font-mono text-[0.72rem] tabular-nums text-muted-foreground transition-colors group-hover/row:text-[var(--project-accent)] md:pt-0 pt-2">
          {pad(index + 1)}
        </span>
        <span className="min-w-0">
          <span
            id={titleId}
            className="display-grotesk block text-[clamp(1.5rem,3.3vw,3.2rem)] leading-[0.95] text-foreground transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/row:translate-x-2"
          >
            {project.title}
          </span>
          <span id={`${titleId}-desc`} className="mt-3 block max-w-2xl text-sm leading-relaxed text-ink-soft md:text-[0.95rem]">
            {project.tagline}
            <span className="sr-only">. Status: {project.status.label}.</span>
          </span>
        </span>
        <span className="col-span-2 col-start-2 flex flex-wrap items-center gap-x-3 gap-y-2 md:col-span-1 md:col-start-auto md:flex-col md:items-start">
          <span className="label-mono text-[0.62rem]">
            {project.categories.map((c) => categoryLabels[c]).join(" / ")} · {project.year}
          </span>
          <ProjectStatusPill project={project} />
        </span>
        <span
          aria-hidden
          className="row-start-1 col-start-3 grid size-11 place-items-center rounded-full border border-hairline text-foreground transition-[background-color,color,border-color,transform] duration-500 group-hover/row:border-foreground group-hover/row:bg-foreground group-hover/row:text-background md:col-start-4"
        >
          <ArrowUpRight className="size-4 transition-transform duration-500 group-hover/row:rotate-45" />
        </span>
      </span>
    </Link>
  );
}

function EmptyState({ label, onReset }: { label: string; onReset: () => void }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-dashed border-hairline px-6 py-16 text-center md:py-24">
      <div aria-hidden className="hairline-grid absolute inset-0 opacity-40 [mask-image:radial-gradient(closest-side,black,transparent)]" />
      <p className="label-mono relative">Nothing here yet</p>
      <p className="display relative mt-4 text-[clamp(1.8rem,4vw,2.6rem)] text-foreground">
        No projects in <em>{label}</em>.
      </p>
      <button
        type="button"
        onClick={onReset}
        className="relative mt-8 inline-flex h-10 items-center rounded-full border border-hairline px-5 font-mono text-[0.72rem] uppercase tracking-[0.14em] text-foreground transition-colors hover:bg-foreground hover:text-background"
      >
        Show all projects
      </button>
    </div>
  );
}
