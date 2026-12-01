"use client";

import { useEffect, useId, useMemo, useRef } from "react";
import { gsap } from "@/components/motion/smooth-scroll";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";
import { DEPTH_ORDER, type Depth, type DomainLink, type DomainSystem, type Technology } from "./universe-data";

/**
 * The orbital "technology universe": five domain systems drawn in SVG (no WebGL; the site
 * owns exactly one canvas). Purely decorative mirror of the accessible tablist/panel, so the
 * whole stage is `aria-hidden`; pointer users can still hover moons and click planets.
 *
 * Motion model (no per-frame React state):
 *  - Selection: GSAP tweens each system in polar space (radius, angle, scale, opacity), so the
 *    chosen system flies to the centre while the others swing round and recede.
 *  - Idle: GSAP's ticker spins the depth rings; paused offscreen, while inspecting a technology,
 *    and entirely under reduced motion (where selection changes are instant).
 */

const VB = 1000;
const C = VB / 2;
export const RING: Record<Depth, number> = { core: 55, working: 100, familiar: 145 };
const PLANET_R = 30;
const SELECTED = { s: 1.5, o: 1, l: RING.familiar * 1.5 + 40 };
const RECEDED = { r: 392, s: 0.5, o: 0.62, l: RING.familiar * 0.5 + 30 };
/** Idle ring spin, degrees per second (core, working, familiar). */
const SPIN = [7, -4.5, 2.6];

interface SystemState {
  r: number;
  a: number;
  s: number;
  o: number;
  /** Label offset below the planet. */
  l: number;
}

/** Target polar state for system `j` when `sel` is selected. */
function targetFor(j: number, sel: number, n: number): SystemState {
  if (j === sel) return { r: 0, a: 0, ...SELECTED };
  const k = (j - sel + n) % n; // 1..n-1, clockwise order after the selected one
  const step = 360 / Math.max(1, n - 1);
  return { r: RECEDED.r, a: -135 + (k - 1) * step, s: RECEDED.s, o: RECEDED.o, l: RECEDED.l };
}

const xy = (st: SystemState) => {
  const rad = (st.a * Math.PI) / 180;
  return { x: C + st.r * Math.cos(rad), y: C + st.r * Math.sin(rad) };
};
const sysTransform = (st: SystemState) => {
  const { x, y } = xy(st);
  return `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${st.s.toFixed(4)})`;
};
const labelTransform = (st: SystemState) => {
  const { x, y } = xy(st);
  return `translate(${x.toFixed(2)} ${(y + st.l).toFixed(2)})`;
};
function linkPath(p: SystemState, q: SystemState) {
  const a = xy(p);
  const b = xy(q);
  // Bow each filament slightly towards the centre so links read as orbital arcs.
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const cx = mx + (C - mx) * 0.38;
  const cy = my + (C - my) * 0.38;
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

/** Deterministic pseudo-random (no hydration mismatch). */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const STARS = (() => {
  const rand = seeded(2027);
  return Array.from({ length: 140 }, () => {
    const a = rand() * Math.PI * 2;
    const r = 60 + Math.sqrt(rand()) * 440;
    return { x: C + r * Math.cos(a), y: C + r * Math.sin(a), r: rand() < 0.12 ? 1.6 : 0.8, o: 0.15 + rand() * 0.45 };
  });
})();

const TICKS = Array.from({ length: 72 }, (_, i) => i * 5);

/** Break long domain labels into two balanced lines so they never spill out of the stage. */
function splitLabel(label: string): string[] {
  const words = label.split(" ");
  if (label.length <= 16 || words.length < 2) return [label];
  let best = 1;
  let bestMax = Infinity;
  for (let i = 1; i < words.length; i++) {
    const max = Math.max(words.slice(0, i).join(" ").length, words.slice(i).join(" ").length);
    if (max < bestMax) {
      bestMax = max;
      best = i;
    }
  }
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}

function moonPosition(system: DomainSystem, depth: Depth, i: number, count: number) {
  const phase = system.index * 37 + DEPTH_ORDER.indexOf(depth) * 23;
  const a = ((i / count) * 360 + phase) * (Math.PI / 180);
  return { x: RING[depth] * Math.cos(a), y: RING[depth] * Math.sin(a) };
}

export interface InspectorData {
  tech: Technology;
  domains: string[];
}

export function OrbitStage({
  systems,
  links,
  selected,
  highlight,
  highlightDomains,
  inspector,
  onSelect,
  onHover,
  className,
}: {
  systems: DomainSystem[];
  links: DomainLink[];
  selected: number;
  highlight: string | null;
  /** Domain indices containing the highlighted technology. */
  highlightDomains: number[];
  inspector: InspectorData | null;
  onSelect: (index: number) => void;
  onHover: (tech: string | null) => void;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const n = systems.length;

  /** Initial layout (selection 0) is rendered by React; GSAP owns these attributes afterwards. */
  const initial = useMemo(() => systems.map((_, j) => targetFor(j, 0, systems.length)), [systems]);

  const rootRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<SVGGElement>(null);
  const sysRefs = useRef<(SVGGElement | null)[]>([]);
  const labelRefs = useRef<(SVGGElement | null)[]>([]);
  const linkRefs = useRef<(SVGPathElement | null)[]>([]);
  const ringRefs = useRef<(SVGGElement | null)[][]>([]);
  const states = useRef<SystemState[]>(initial.map((s) => ({ ...s })));
  const bgAngle = useRef({ a: 0 });
  const firstRun = useRef(true);
  const paused = useRef({ offscreen: true, inspecting: false });

  // Inspecting a technology freezes the spin so the highlighted moons hold still.
  useEffect(() => {
    paused.current.inspecting = highlight !== null;
  }, [highlight]);

  // Selection choreography.
  useEffect(() => {
    const apply = () => {
      states.current.forEach((st, j) => {
        const g = sysRefs.current[j];
        const label = labelRefs.current[j];
        if (g) {
          g.setAttribute("transform", sysTransform(st));
          g.setAttribute("opacity", st.o.toFixed(3));
        }
        if (label) label.setAttribute("transform", labelTransform(st));
      });
      links.forEach((link, i) => {
        linkRefs.current[i]?.setAttribute("d", linkPath(states.current[link.a], states.current[link.b]));
      });
      bgRef.current?.setAttribute("transform", `rotate(${bgAngle.current.a.toFixed(2)} ${C} ${C})`);
    };

    const targets = systems.map((_, j) => targetFor(j, selected, n));
    const wasFirst = firstRun.current;
    firstRun.current = false;

    if (reduce || wasFirst) {
      states.current.forEach((st, j) => Object.assign(st, targets[j]));
      apply();
      return;
    }

    const tl = gsap.timeline({ defaults: { duration: 1.25, ease: "expo.inOut" }, onUpdate: apply });
    states.current.forEach((st, j) => {
      const target = { ...targets[j] };
      if (st.r < 1) st.a = target.a; // leaving the centre: start on its new bearing
      if (target.r < 1) target.a = st.a; // arriving at the centre: keep bearing
      const delta = ((((target.a - st.a) % 360) + 540) % 360) - 180; // shortest swing
      tl.to(st, { ...target, a: st.a + delta }, 0);
    });
    tl.to(bgAngle.current, { a: bgAngle.current.a - 30, duration: 1.6, ease: "power3.inOut" }, 0);
    return () => {
      tl.kill();
    };
  }, [selected, reduce, systems, links, n]);

  // Idle spin, paused offscreen / while inspecting / under reduced motion.
  useEffect(() => {
    if (reduce) return;
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver(([entry]) => {
      paused.current.offscreen = !entry.isIntersecting;
    });
    io.observe(root);
    const angles = systems.map(() => [0, 0, 0]);
    const tick = (_time: number, deltaMs: number) => {
      if (paused.current.offscreen || paused.current.inspecting || document.hidden) return;
      const dt = Math.min(deltaMs, 64) / 1000;
      angles.forEach((rings, j) => {
        rings.forEach((angle, d) => {
          const next = (angle + SPIN[d] * dt) % 360;
          rings[d] = next;
          ringRefs.current[j]?.[d]?.setAttribute("transform", `rotate(${next.toFixed(2)})`);
        });
      });
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      io.disconnect();
    };
  }, [reduce, systems]);

  const highlightSet = new Set(highlightDomains);

  return (
    <div ref={rootRef} className={cn("relative", className)} aria-hidden>
      <svg
        viewBox={`0 0 ${VB} ${VB}`}
        className="block h-auto w-full overflow-visible select-none"
        onPointerLeave={() => onHover(null)}
      >
        <defs>
          <radialGradient id={`${uid}-halo`}>
            <stop offset="0%" style={{ stopColor: "var(--cobalt)", stopOpacity: 0.32 }} />
            <stop offset="55%" style={{ stopColor: "var(--cobalt)", stopOpacity: 0.06 }} />
            <stop offset="100%" style={{ stopColor: "var(--cobalt)", stopOpacity: 0 }} />
          </radialGradient>
        </defs>

        {/* Instrument backdrop: halo, starfield, bearing ring, crosshair. */}
        <circle cx={C} cy={C} r={500} fill="var(--background)" opacity={0.86} />
        <circle cx={C} cy={C} r={360} fill={`url(#${uid}-halo)`} />
        <g ref={bgRef} className="text-foreground">
          {STARS.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="currentColor" opacity={s.o * 0.7} />
          ))}
          {TICKS.map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const major = deg % 30 === 0;
            const r1 = 472;
            const r2 = major ? 490 : 480;
            return (
              <line
                key={deg}
                x1={C + r1 * Math.cos(rad)}
                y1={C + r1 * Math.sin(rad)}
                x2={C + r2 * Math.cos(rad)}
                y2={C + r2 * Math.sin(rad)}
                stroke="currentColor"
                strokeOpacity={major ? 0.4 : 0.16}
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </g>
        <g className="text-foreground" fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke">
          <circle cx={C} cy={C} r={RECEDED.r} strokeOpacity={0.14} strokeDasharray="2 6" />
          <circle cx={C} cy={C} r={462} strokeOpacity={0.1} />
          <line x1={C} y1={20} x2={C} y2={VB - 20} strokeOpacity={0.06} />
          <line x1={20} y1={C} x2={VB - 20} y2={C} strokeOpacity={0.06} />
        </g>

        {/* Interconnection filaments: solid = shared technology, dotted = shared case study. */}
        <g fill="none">
          {links.map((link, i) => {
            const touchesSelected = link.a === selected || link.b === selected;
            const lit = highlight !== null && highlightSet.has(link.a) && highlightSet.has(link.b);
            const tech = link.sharedTech.length > 0;
            return (
              <path
                key={`${link.a}-${link.b}`}
                ref={(el) => {
                  linkRefs.current[i] = el;
                }}
                d={linkPath(initial[link.a], initial[link.b])}
                stroke={lit ? "var(--signal)" : "var(--foreground)"}
                strokeWidth={lit ? 2 : tech ? 1.25 : 1}
                strokeDasharray={tech ? "6 6" : "1.5 7"}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                className={cn(
                  "transition-[opacity,stroke] duration-500",
                  tech && touchesSelected && "motion-safe:animate-dash",
                  lit ? "opacity-100" : touchesSelected ? "opacity-50" : "opacity-[0.14]",
                )}
              />
            );
          })}
        </g>

        {/* Domain systems. Outer <g>: GSAP transform/opacity. Inner <g>: React highlight state. */}
        {systems.map((system, j) => {
          const isSelected = j === selected;
          const dimmed = highlight !== null && !highlightSet.has(j);
          return (
            <g
              key={system.id}
              ref={(el) => {
                sysRefs.current[j] = el;
              }}
              transform={sysTransform(initial[j])}
              opacity={initial[j].o}
              style={{ color: system.color }}
            >
              <g className={cn("transition-opacity duration-500", dimmed ? "opacity-25" : "opacity-100")}>
                <radialGradient id={`${uid}-p${j}`} cx="35%" cy="30%">
                  <stop offset="0%" style={{ stopColor: "currentColor", stopOpacity: 0.95 }} />
                  <stop offset="60%" style={{ stopColor: "currentColor", stopOpacity: 0.28 }} />
                  <stop offset="100%" style={{ stopColor: "currentColor", stopOpacity: 0.05 }} />
                </radialGradient>

                {/* Depth rings: radius encodes depth (core inner → familiar outer). */}
                {DEPTH_ORDER.map((depth) => (
                  <circle
                    key={depth}
                    r={RING[depth]}
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity={isSelected ? 0.38 : 0.28}
                    strokeDasharray={depth === "familiar" ? "2 5" : undefined}
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
                {isSelected
                  ? DEPTH_ORDER.map((depth) => (
                      <text
                        key={depth}
                        x={0}
                        y={-RING[depth] - 6}
                        textAnchor="middle"
                        className="hidden fill-current font-mono text-[7.5px] uppercase tracking-[0.2em] opacity-70 md:block"
                      >
                        {depth}
                      </text>
                    ))
                  : null}

                {/* Moons: one per technology, on its depth ring. Rings spin independently. */}
                {DEPTH_ORDER.map((depth, d) => {
                  const techs = system.byDepth[depth];
                  return (
                    <g
                      key={depth}
                      ref={(el) => {
                        (ringRefs.current[j] ??= [])[d] = el;
                      }}
                    >
                      {techs.map((tech, i) => {
                        const { x, y } = moonPosition(system, depth, i, techs.length);
                        const lit = highlight === tech.name;
                        const faded = highlight !== null && !lit;
                        return (
                          <g
                            key={tech.name}
                            transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}
                            onPointerEnter={() => onHover(tech.name)}
                            className={cn("transition-opacity duration-300", faded && "opacity-30")}
                          >
                            <circle r={14} fill="transparent" />
                            {lit ? (
                              <circle r={13} fill="none" stroke="var(--signal)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
                            ) : null}
                            {depth === "core" ? (
                              <circle r={6.5} fill={lit ? "var(--signal)" : "currentColor"} />
                            ) : depth === "working" ? (
                              <circle
                                r={5}
                                fill={lit ? "var(--signal)" : "currentColor"}
                                fillOpacity={lit ? 1 : 0.45}
                                stroke={lit ? "var(--signal)" : "currentColor"}
                                vectorEffect="non-scaling-stroke"
                              />
                            ) : (
                              <circle
                                r={4.5}
                                fill={lit ? "var(--signal)" : "none"}
                                stroke={lit ? "var(--signal)" : "currentColor"}
                                strokeWidth={1.25}
                                vectorEffect="non-scaling-stroke"
                              />
                            )}
                          </g>
                        );
                      })}
                    </g>
                  );
                })}

                {/* Planet. Receded planets are click targets for pointer users. */}
                <g
                  onClick={isSelected ? undefined : () => onSelect(j)}
                  className={isSelected ? undefined : "cursor-pointer"}
                  data-cursor={isSelected ? undefined : "view"}
                  data-cursor-label={isSelected ? undefined : "Focus"}
                >
                  {isSelected ? <circle r={PLANET_R + 22} fill="currentColor" opacity={0.08} /> : null}
                  <circle r={PLANET_R + 18} fill="transparent" />
                  <circle r={PLANET_R} fill={`url(#${uid}-p${j})`} />
                  <circle r={PLANET_R} fill="none" stroke="currentColor" strokeOpacity={0.8} vectorEffect="non-scaling-stroke" />
                  <text
                    y={4.5}
                    textAnchor="middle"
                    className="fill-foreground font-mono text-[13px] font-medium tracking-[0.08em]"
                  >
                    {String(j + 1).padStart(2, "0")}
                  </text>
                </g>
              </g>
            </g>
          );
        })}

        {/* Domain labels (unscaled so they stay legible at every zoom level). */}
        {systems.map((system, j) => {
          const isSelected = j === selected;
          return (
            <g
              key={system.id}
              ref={(el) => {
                labelRefs.current[j] = el;
              }}
              transform={labelTransform(initial[j])}
              className="pointer-events-none"
            >
              <text
                textAnchor="middle"
                className={cn(
                  "font-mono uppercase transition-[fill,opacity] duration-500",
                  isSelected
                    ? "fill-foreground text-[34px] tracking-[0.16em] md:text-[19px]"
                    : "fill-muted-foreground text-[28px] tracking-[0.14em] md:text-[15px]",
                  highlight !== null && !highlightSet.has(j) && "opacity-40",
                )}
              >
                {splitLabel(system.label).map((line, i) => (
                  <tspan key={i} x={0} dy={i === 0 ? 0 : "1.25em"}>
                    {line}
                  </tspan>
                ))}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Instrument annotations */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between font-mono text-[0.6rem] uppercase tracking-[0.18em] text-muted-foreground">
        <span>fig. 02 · technology universe</span>
        <span className="text-right">
          sys {String(selected + 1).padStart(2, "0")}/{String(n).padStart(2, "0")}
        </span>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 font-mono text-[0.6rem] uppercase tracking-[0.18em] text-muted-foreground">
        <div className="min-w-0 max-w-[75%]">
          {inspector ? (
            <div className="mat-frost rounded-md px-3 py-2 normal-case tracking-normal">
              <p className="font-mono text-[0.62rem] uppercase tracking-[0.18em] text-signal">Inspecting</p>
              <p className="mt-1 truncate text-sm text-foreground">
                {inspector.tech.name}
                <span className="ml-2 font-mono text-[0.62rem] uppercase tracking-[0.16em] text-muted-foreground">
                  {inspector.tech.depth}
                </span>
              </p>
              <p className="mt-1 text-[0.72rem] leading-snug text-muted-foreground">
                {inspector.domains.join(" · ")}
                {inspector.tech.projects.length
                  ? ` — ${inspector.tech.projects.map((p) => p.title).join(", ")}`
                  : " — no case study linked"}
              </p>
            </div>
          ) : (
            <span className="hidden sm:inline">hover a moon or technology to trace it</span>
          )}
        </div>
        <span className="shrink-0">illustrative map</span>
      </div>
    </div>
  );
}
