"use client";

import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { ArrowUpRight } from "lucide-react";
import { getProject, skillClusters, type SkillCluster } from "@/content";
import { Section } from "@/components/layout/section";
import { Reveal, DURATION, EASE_OUT_EXPO } from "@/components/motion/reveal";
import { SkillConstellation } from "@/components/scene/skill-constellation";
import { useCapabilities } from "@/lib/hooks/use-capabilities";
import { cn } from "@/lib/utils";

type Depth = SkillCluster["skills"][number]["depth"];

/** Honest depth markers (mirrors the definitions documented in src/content/skills.ts). */
const DEPTH: Record<Depth, { label: string; level: number; description: string }> = {
  core: { label: "Core", level: 3, description: "Used substantially across several shipped projects" },
  working: { label: "Working", level: 2, description: "Used in at least one real project; comfortable building with it" },
  familiar: { label: "Familiar", level: 1, description: "Studied or used lightly; would ramp up quickly" },
};

const pad = (n: number) => String(n).padStart(2, "0");

function DepthMarker({ depth }: { depth: Depth }) {
  const { label, level } = DEPTH[depth];
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden className="flex items-center gap-[3px]">
        {[1, 2, 3].map((n) => (
          <span
            key={n}
            className={cn("h-2.5 w-[3px] rounded-full", n <= level ? "bg-signal" : "bg-foreground/15")}
          />
        ))}
      </span>
      <span className="font-mono text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">{label}</span>
    </span>
  );
}

/**
 * Expertise: skill clusters as an accessible tab interface, mirrored by the decorative
 * 3D constellation. Both are driven by the same `activeId` state.
 */
export function Expertise() {
  const clusters = skillClusters;
  const [activeId, setActiveId] = useState<string>(clusters[0]?.id ?? "");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const baseId = useId();
  const reduce = useReducedMotion();
  const caps = useCapabilities();

  const activeIndex = Math.max(
    0,
    clusters.findIndex((cluster) => cluster.id === activeId),
  );
  const active = clusters[activeIndex];
  const tabId = (id: string) => `${baseId}-tab-${id}`;
  const panelId = `${baseId}-panel`;

  /** Keep the selected chip visible inside the mobile horizontal scroller without moving the page. */
  const revealTab = (index: number) => {
    const scroller = scrollerRef.current;
    const tab = tabRefs.current[index];
    if (!scroller || !tab || scroller.scrollWidth <= scroller.clientWidth) return;
    const left = tab.offsetLeft - (scroller.clientWidth - tab.offsetWidth) / 2;
    scroller.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
  };

  const selectIndex = (index: number, focus: boolean) => {
    const wrapped = (index + clusters.length) % clusters.length;
    setActiveId(clusters[wrapped].id);
    if (focus) tabRefs.current[wrapped]?.focus({ preventScroll: true });
    revealTab(wrapped);
  };

  const selectId = (id: string) => {
    const index = clusters.findIndex((cluster) => cluster.id === id);
    if (index >= 0) selectIndex(index, false);
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        next = activeIndex + 1;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        next = activeIndex - 1;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = clusters.length - 1;
        break;
    }
    if (next === null) return;
    event.preventDefault();
    selectIndex(next, true);
  };

  if (!active) return null;

  const coreCount = active.skills.filter((s) => s.depth === "core").length;

  const panelBody = (
    <>
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="display text-[2.4rem] leading-none text-foreground md:text-5xl">{active.label}</h3>
        <span className="label-mono shrink-0">
          {pad(activeIndex + 1)} / {pad(clusters.length)}
        </span>
      </div>
      <p className="mt-4 max-w-[54ch] text-base leading-relaxed text-muted-foreground md:text-lg">{active.blurb}</p>
      <p className="label-mono mt-6">
        {active.skills.length} skills{coreCount > 0 ? ` · ${coreCount} core` : ""}
      </p>

      <ul className="mt-4 border-t border-hairline">
        {active.skills.map((skill) => {
          const evidence = (skill.projects ?? [])
            .map((slug) => {
              const project = getProject(slug);
              return project ? { slug, title: project.title } : null;
            })
            .filter((p): p is { slug: string; title: string } => p !== null);
          return (
            <li
              key={skill.name}
              className="grid gap-3 border-b border-hairline py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6"
            >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <span className="text-base font-medium text-foreground">{skill.name}</span>
                <DepthMarker depth={skill.depth} />
              </div>
              {evidence.length > 0 ? (
                <ul aria-label={`Case studies using ${skill.name}`} className="flex flex-wrap gap-1.5 sm:justify-end">
                  {evidence.map(({ slug, title }) => (
                    <li key={slug}>
                      <Link
                        href={`/projects/${slug}`}
                        className="group/chip inline-flex h-8 items-center gap-1 rounded-full border border-hairline px-3 text-xs text-ink-soft transition-colors hover:border-signal/50 hover:text-foreground pointer-coarse:h-10"
                      >
                        {title}
                        <ArrowUpRight
                          aria-hidden
                          className="size-3 opacity-60 transition-transform duration-300 group-hover/chip:-translate-y-px group-hover/chip:translate-x-px group-hover/chip:opacity-100"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <span className="font-mono text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground/70 sm:text-right">
                  No case study linked
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );

  return (
    <Section
      id="expertise"
      index="02"
      eyebrow="Expertise"
      title="Skills, mapped to the work that proves them."
      intro="No percentage bars. Every skill carries an honest depth marker and links to the case studies where it is actually used."
    >
      <div className="grid gap-14 lg:grid-cols-12 lg:gap-14">
        <div className="min-w-0 lg:col-span-7">
          {/* Cluster selector: horizontal chips on small screens, an indexed two-column list on desktop. */}
          <Reveal y={12}>
            <div
              ref={scrollerRef}
              role="tablist"
              aria-label="Skill clusters"
              aria-orientation="horizontal"
              onKeyDown={onTabKeyDown}
              className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [mask-image:linear-gradient(to_right,transparent,black_1rem,black_calc(100%-2.5rem),transparent)] sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-2 lg:gap-x-8 lg:gap-y-0 lg:overflow-visible lg:px-0 lg:pb-0 lg:[mask-image:none] [&::-webkit-scrollbar]:hidden"
            >
              {clusters.map((cluster, i) => {
                const selected = cluster.id === active.id;
                return (
                  <button
                    key={cluster.id}
                    ref={(el) => {
                      tabRefs.current[i] = el;
                    }}
                    type="button"
                    role="tab"
                    id={tabId(cluster.id)}
                    aria-selected={selected}
                    aria-controls={panelId}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => selectIndex(i, false)}
                    className={cn(
                      "group relative flex h-10 shrink-0 snap-start items-center gap-3 whitespace-nowrap rounded-full border px-4 text-sm transition-colors duration-300",
                      "lg:h-auto lg:w-full lg:rounded-none lg:border-0 lg:border-b lg:border-hairline lg:px-1 lg:py-4 lg:text-left lg:text-base",
                      selected
                        ? "border-foreground bg-foreground text-background lg:bg-transparent lg:text-foreground"
                        : "border-hairline text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "hidden font-mono text-[0.68rem] tracking-[0.14em] lg:inline",
                        selected ? "text-signal" : "text-muted-foreground",
                      )}
                    >
                      {pad(i + 1)}
                    </span>
                    <span>{cluster.label}</span>
                    <span aria-hidden className="ml-auto hidden font-mono text-xs text-muted-foreground lg:inline">
                      {cluster.skills.length}
                    </span>
                    {/* Active rule (desktop) */}
                    <span
                      aria-hidden
                      className={cn(
                        "absolute -bottom-px left-0 hidden h-px w-full origin-left bg-signal transition-transform duration-500 ease-out-expo lg:block",
                        selected ? "scale-x-100" : "scale-x-0",
                      )}
                    />
                  </button>
                );
              })}
            </div>
          </Reveal>

          {/* Selected cluster */}
          <div
            role="tabpanel"
            id={panelId}
            aria-labelledby={tabId(active.id)}
            tabIndex={0}
            className="mt-10 rounded-md lg:mt-14"
          >
            {reduce ? (
              panelBody
            ) : (
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={active.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: DURATION.base, ease: EASE_OUT_EXPO } }}
                  exit={{ opacity: 0, y: -8, transition: { duration: 0.18, ease: "easeIn" } }}
                >
                  {panelBody}
                </motion.div>
              </AnimatePresence>
            )}
          </div>

          {/* Depth legend */}
          <div className="mt-10">
            <h3 className="label-mono">Depth key</h3>
            <dl className="mt-4 grid gap-3 sm:grid-cols-3 sm:gap-6">
              {(Object.keys(DEPTH) as Depth[]).map((depth) => (
                <div key={depth}>
                  <dt>
                    <DepthMarker depth={depth} />
                  </dt>
                  <dd className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{DEPTH[depth].description}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Decorative constellation (aria-hidden by contract), synced with the selector.
            Not mounted on phones, where the chip list carries the whole interaction. */}
        <div className="hidden md:block lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-hairline bg-surface/40 lg:aspect-[4/5]">
              <div
                aria-hidden
                className="hairline-grid absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]"
              />
              {caps.ready && !caps.compact ? (
                <div className="absolute inset-0">
                  <SkillConstellation clusters={clusters} activeId={active.id} onSelect={selectId} />
                </div>
              ) : null}
              <span aria-hidden className="label-mono pointer-events-none absolute left-5 top-4 text-[0.62rem]">
                fig. 02 — skill constellation
              </span>
              <span
                aria-hidden
                className="label-mono pointer-events-none absolute bottom-4 left-5 flex items-center gap-2 text-[0.62rem] text-foreground"
              >
                <span className="size-1.5 rounded-full bg-signal" />
                {active.label}
              </span>
              <span aria-hidden className="label-mono pointer-events-none absolute bottom-4 right-5 text-[0.62rem]">
                illustrative
              </span>
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}
