"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { Reveal, DURATION, EASE_OUT_EXPO } from "@/components/motion/reveal";
import { OrbitStage } from "@/components/expertise/orbit-stage";
import { DomainPanel } from "@/components/expertise/domain-panel";
import { DepthGlyph } from "@/components/expertise/depth-glyph";
import { DEPTH_INFO, DEPTH_ORDER, buildUniverse } from "@/components/expertise/universe-data";
import { cn } from "@/lib/utils";

/** Derived once from `skillDomains` + `skillClusters` (content is static). */
const UNIVERSE = buildUniverse();

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Expertise, "technology universe": five domain systems in an interactive SVG orbit.
 * The accessible interface is the vertical tablist + tabpanel; the orbit mirrors it (aria-hidden).
 * Selecting a domain flies its system to the centre; hovering/pinning a technology traces it
 * across every domain and case study that shares it.
 */
export function Expertise() {
  const { systems, links, techDomains, technologyCount, caseStudyCount } = UNIVERSE;
  const [selected, setSelected] = useState(0);
  const [hovered, setHovered] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();
  const reduce = useReducedMotion();

  const system = systems[selected];
  const highlight = hovered ?? pinned;
  const highlightDomains = highlight ? (techDomains.get(highlight) ?? []) : [];
  const inspectedTech = highlight
    ? systems[highlightDomains.includes(selected) ? selected : (highlightDomains[0] ?? selected)]?.technologies.find(
        (t) => t.name === highlight,
      )
    : undefined;

  const tabId = (id: string) => `${baseId}-tab-${id}`;
  const panelId = `${baseId}-panel`;

  const select = (index: number, focus = false) => {
    const next = (index + systems.length) % systems.length;
    setSelected(next);
    setPinned(null);
    setHovered(null);
    if (focus) tabRefs.current[next]?.focus();
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = {
      ArrowDown: selected + 1,
      ArrowRight: selected + 1,
      ArrowUp: selected - 1,
      ArrowLeft: selected - 1,
      Home: 0,
      End: systems.length - 1,
    };
    if (!(event.key in keys)) return;
    event.preventDefault();
    select(keys[event.key], true);
  };

  if (!system) return null;

  return (
    <section
      id="expertise"
      aria-labelledby="expertise-title"
      className="relative scroll-mt-20 overflow-x-clip py-24 md:py-36"
    >
      {/* Chamber atmosphere: cobalt light pooled behind the orbit, hairline grid fragment, ghost word. */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-background/45 md:bg-background/25" />
        <div className="atmosphere absolute inset-0 opacity-90 [--x:30%] [--y:58%]" />
        <div className="hairline-grid absolute right-0 top-0 h-[36rem] w-[60%] opacity-40 [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]" />
        <span className="display-grotesk text-outline absolute -right-[4vw] top-[34%] select-none whitespace-nowrap text-[clamp(7rem,22vw,24rem)] leading-none opacity-[0.22]">
          Orbit
        </span>
      </div>

      <div className="container-wide relative">
        {/* Header */}
        <header className="grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-12">
          <div className="lg:col-span-12">
            <Reveal y={12}>
              <p className="label-mono flex flex-wrap items-center gap-3">
                <span className="text-signal">02</span>
                <span aria-hidden className="h-px w-8 bg-hairline" />
                <span>Expertise</span>
                <span aria-hidden className="text-muted-foreground/60">/ Chamber · orbital system</span>
              </p>
            </Reveal>
            <h2
              id="expertise-title"
              className="display-grotesk mt-6 text-[clamp(2.6rem,8.6vw,9.25rem)] text-foreground"
            >
              <span className="block">Technology</span>
              <span className="block text-metal">
                Universe<span className="text-signal">.</span>
              </span>
            </h2>
          </div>
          <div className="lg:col-span-12">
            <Reveal delay={0.1} className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-12">
              <p className="display text-[1.7rem] italic leading-[1.1] text-foreground md:text-[2.1rem] lg:col-span-6 lg:text-[2.4rem]">
                Five domains, each orbited by the technologies behind it, and anchored to the case studies that
                prove it.
              </p>
              <p className="max-w-[40ch] text-sm leading-relaxed text-muted-foreground md:text-base lg:col-span-3 lg:col-start-7">
                No percentage bars. Orbit radius is an honest depth marker: core, working or familiar.
              </p>
              <dl className="grid grid-cols-3 border-y border-hairline lg:col-span-3">
                {[
                  { term: "Domains", value: systems.length },
                  { term: "Technologies", value: technologyCount },
                  { term: "Case studies", value: caseStudyCount },
                ].map(({ term, value }, i) => (
                  <div key={term} className={cn("py-3", i > 0 && "border-l border-hairline pl-4")}>
                    <dt className="font-mono text-[0.6rem] uppercase tracking-[0.18em] text-muted-foreground">{term}</dt>
                    <dd className="display-grotesk mt-1 text-2xl text-foreground md:text-3xl">{pad(value)}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>
        </header>

        <div className="mt-12 grid gap-8 md:mt-16 lg:grid-cols-12 lg:gap-x-12 lg:gap-y-8">
          {/* Domain selector */}
          <div
            role="tablist"
            aria-label="Expertise domains"
            aria-orientation="vertical"
            onKeyDown={onTabKeyDown}
            className="grid gap-1.5 lg:col-span-5 lg:col-start-8 lg:row-start-1"
          >
            {systems.map((s, i) => {
              const isSelected = i === selected;
              const isTraced = highlightDomains.includes(i);
              return (
                <button
                  key={s.id}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={tabId(s.id)}
                  aria-selected={isSelected}
                  aria-controls={panelId}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => select(i)}
                  data-cursor="link"
                  className={cn(
                    "group relative grid min-h-12 grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-3 overflow-hidden rounded-lg border px-3.5 py-2.5 text-left transition-[background-color,border-color,color] duration-500 md:min-h-14",
                    isSelected
                      ? "mat-frost border-foreground/15 text-foreground"
                      : "border-transparent text-muted-foreground hover:border-hairline hover:text-foreground",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-y-2 left-0 w-[3px] rounded-full transition-transform duration-500 ease-out-expo",
                      isSelected ? "scale-y-100" : "scale-y-0",
                    )}
                    style={{ backgroundColor: s.color }}
                  />
                  <span aria-hidden className="font-mono text-[0.7rem] tracking-[0.14em]" style={{ color: s.color }}>
                    {pad(i + 1)}
                  </span>
                  <span
                    className={cn(
                      "truncate text-base transition-colors md:text-lg",
                      isSelected ? "font-medium text-foreground" : "",
                    )}
                  >
                    {s.label}
                  </span>
                  <span aria-hidden className="flex items-center gap-2 font-mono text-[0.62rem] uppercase tracking-[0.14em]">
                    {isTraced && !isSelected ? <span className="size-1.5 rounded-full bg-signal" /> : null}
                    <span className="hidden sm:inline">{pad(s.technologies.length)} tech</span>
                    <span className="sm:hidden">{pad(s.technologies.length)}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Orbit stage (decorative mirror of the tabs) */}
          <div className="min-w-0 lg:col-span-7 lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <div className="lg:sticky lg:top-24">
              <div className="relative mx-auto w-full max-w-[min(100%,52rem)] py-7">
                <OrbitStage
                  systems={systems}
                  links={links}
                  selected={selected}
                  highlight={highlight}
                  highlightDomains={highlightDomains}
                  inspector={
                    inspectedTech
                      ? { tech: inspectedTech, domains: highlightDomains.map((d) => systems[d].label) }
                      : null
                  }
                  onSelect={(i) => select(i)}
                  onHover={setHovered}
                />
              </div>
              {/* Keys: depth (orbit radius + glyph) and filament types */}
              <div className="mt-4 grid gap-x-8 gap-y-3 rounded-xl border border-hairline bg-background/80 p-4 backdrop-blur-md sm:grid-cols-3 sm:p-5">
                {DEPTH_ORDER.map((depth) => (
                  <div key={depth} className="flex gap-2.5">
                    <DepthGlyph depth={depth} className="mt-0.5 text-foreground" />
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      <span className="font-mono uppercase tracking-[0.16em] text-foreground">
                        {DEPTH_INFO[depth].label}
                      </span>{" "}
                      · {depth === "core" ? "inner orbit" : depth === "working" ? "middle orbit" : "outer orbit"}.{" "}
                      {DEPTH_INFO[depth].description}.
                    </p>
                  </div>
                ))}
              </div>
              <p className="mt-3 flex flex-wrap gap-x-6 gap-y-1 px-1 font-mono text-[0.6rem] uppercase tracking-[0.16em] text-muted-foreground">
                <span className="inline-flex items-center gap-2">
                  <svg aria-hidden viewBox="0 0 24 4" className="h-1 w-6">
                    <line x1="0" y1="2" x2="24" y2="2" stroke="currentColor" strokeDasharray="4 3" />
                  </svg>
                  Shared technology
                </span>
                <span className="inline-flex items-center gap-2">
                  <svg aria-hidden viewBox="0 0 24 4" className="h-1 w-6">
                    <line x1="0" y1="2" x2="24" y2="2" stroke="currentColor" strokeDasharray="1 4" strokeLinecap="round" />
                  </svg>
                  Shared case study
                </span>
              </p>
            </div>
          </div>

          {/* Detail panel */}
          <div
            role="tabpanel"
            id={panelId}
            aria-labelledby={tabId(system.id)}
            tabIndex={0}
            className="mat-brushed relative min-w-0 overflow-hidden rounded-2xl p-5 sm:p-7 md:p-8 lg:col-span-5 lg:col-start-8 lg:row-start-2"
          >
            {reduce ? (
              <DomainPanel
                universe={UNIVERSE}
                system={system}
                highlight={highlight}
                pinned={pinned}
                onHover={setHovered}
                onTogglePin={(name) => setPinned((p) => (p === name ? null : name))}
                onSelect={(i) => select(i)}
              />
            ) : (
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={system.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    transition: { duration: DURATION.base, ease: EASE_OUT_EXPO, delay: 0.15 },
                  }}
                  exit={{ opacity: 0, y: -10, transition: { duration: 0.2, ease: "easeIn" } }}
                >
                  <DomainPanel
                    universe={UNIVERSE}
                    system={system}
                    highlight={highlight}
                    pinned={pinned}
                    onHover={setHovered}
                    onTogglePin={(name) => setPinned((p) => (p === name ? null : name))}
                    onSelect={(i) => select(i)}
                  />
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
