"use client";

import { useId, useMemo, useState } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from "motion/react";
import { ProjectCard } from "@/components/projects/project-card";
import { EASE_OUT_EXPO } from "@/components/motion/reveal";
import { categoryLabels, type Project, type ProjectCategory } from "@/content";
import { cn } from "@/lib/utils";

type Filter = ProjectCategory | "all";

/** Category order follows `categoryLabels`, so the chip row is stable and content-driven. */
const CATEGORY_ORDER = Object.keys(categoryLabels) as ProjectCategory[];

/**
 * Client-side category filter for /projects.
 *
 * - Chips live in a `role="group"`; each is a toggle button with `aria-pressed`.
 * - The grid re-flows with shared-layout animation (cards slide into new slots,
 *   leaving cards fade out). `MotionConfig reducedMotion="user"` drops the transforms
 *   for users who prefer reduced motion.
 * - A polite live region announces the result count after each change.
 */
export function ProjectFilter({ projects }: { projects: Project[] }) {
  const [filter, setFilter] = useState<Filter>("all");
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

  // Original position in the full list, so card numbers stay stable while filtering.
  const indexOf = useMemo(() => new Map(projects.map((p, i) => [p.slug, i])), [projects]);

  const chips: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: "All", count: projects.length },
    ...CATEGORY_ORDER.map((id) => ({ id, label: categoryLabels[id], count: counts.get(id) ?? 0 })),
  ];

  const activeLabel = filter === "all" ? "all categories" : categoryLabels[filter];

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex flex-col gap-10 md:gap-14">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <p id={groupLabelId} className="label-mono">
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
                    <span
                      className={cn(
                        "relative tabular-nums",
                        active ? "text-background/70" : "text-muted-foreground/70",
                      )}
                    >
                      <span className="sr-only">(</span>
                      {String(chip.count).padStart(2, "0")}
                      <span className="sr-only"> projects)</span>
                    </span>
                  </button>
                );
              })}
            </LayoutGroup>
          </div>
        </div>

        <p aria-live="polite" className="sr-only">
          {`Showing ${visible.length} ${visible.length === 1 ? "project" : "projects"} in ${activeLabel}.`}
        </p>

        {visible.length > 0 ? (
          <motion.ul
            layout
            aria-label={`Projects: ${activeLabel}`}
            className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6 xl:grid-cols-3"
          >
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
          <EmptyState label={activeLabel} onReset={() => setFilter("all")} />
        )}
      </div>
    </MotionConfig>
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
