"use client";

import Link from "next/link";
import type { PointerEvent } from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { DepthGlyph } from "./depth-glyph";
import { DEPTH_INFO, DEPTH_ORDER, connectionsOf, type DomainSystem, type Universe } from "./universe-data";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Body of the Expertise tabpanel: tagline, technologies grouped by depth (each one a toggle that
 * traces it across the universe), the case studies that evidence the domain, and its connections.
 */
export function DomainPanel({
  universe,
  system,
  highlight,
  pinned,
  onHover,
  onTogglePin,
  onSelect,
}: {
  universe: Universe;
  system: DomainSystem;
  highlight: string | null;
  pinned: string | null;
  onHover: (tech: string | null) => void;
  onTogglePin: (tech: string) => void;
  onSelect: (index: number) => void;
}) {
  const total = universe.systems.length;
  const highlighted = highlight ? system.technologies.find((t) => t.name === highlight) : undefined;
  const litProjects = new Set(highlighted?.projects.map((p) => p.slug) ?? []);
  const pinnedTech = pinned ? system.technologies.find((t) => t.name === pinned) : undefined;
  const connections = connectionsOf(universe, system.index);

  const mouseOnly = (fn: () => void) => (event: PointerEvent) => {
    if (event.pointerType === "mouse") fn();
  };

  return (
    <div style={{ color: system.color }}>
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0">
          <p className="flex items-center gap-2.5 font-mono text-[0.68rem] uppercase tracking-[0.2em] text-foreground/80">
            <span aria-hidden className="size-2 rounded-full bg-current" style={{ color: system.color }} />
            System {pad(system.index + 1)} <span className="text-muted-foreground">/ {pad(total)}</span>
          </p>
          <h3 className="display mt-3 text-[2.4rem] leading-[0.98] text-foreground md:text-[3.1rem]">
            {system.label}
          </h3>
        </div>
        <span
          aria-hidden
          className="display-grotesk text-outline -mt-1 shrink-0 text-[3.6rem] leading-none md:text-[5rem]"
        >
          {pad(system.index + 1)}
        </span>
      </div>
      <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-ink-soft md:text-lg">{system.tagline}</p>

      {/* Technologies by depth */}
      <div className="mt-8 border-t border-hairline pt-6">
        <h4 className="label-mono flex items-center justify-between gap-4">
          <span>Technologies</span>
          <span className="text-foreground/70">{pad(system.technologies.length)}</span>
        </h4>
        <div className="mt-2 divide-y divide-hairline">
          {DEPTH_ORDER.filter((depth) => system.byDepth[depth].length > 0).map((depth) => (
            <div key={depth} className="grid gap-3 py-4 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:gap-4">
              <p className="flex items-center gap-2 pt-1.5 font-mono text-[0.66rem] uppercase tracking-[0.18em] text-muted-foreground">
                <DepthGlyph depth={depth} className="text-current" />
                <span style={{ color: "var(--muted-foreground)" }}>{DEPTH_INFO[depth].label}</span>
              </p>
              <ul className="flex flex-wrap gap-1.5" aria-label={`${DEPTH_INFO[depth].label} technologies`}>
                {system.byDepth[depth].map((tech) => {
                  const isPinned = pinned === tech.name;
                  const isLit = highlight === tech.name;
                  return (
                    <li key={tech.name}>
                      <button
                        type="button"
                        aria-pressed={isPinned}
                        onClick={() => onTogglePin(tech.name)}
                        onPointerEnter={mouseOnly(() => onHover(tech.name))}
                        onPointerLeave={mouseOnly(() => onHover(null))}
                        onFocus={() => onHover(tech.name)}
                        onBlur={() => onHover(null)}
                        data-cursor="link"
                        className={cn(
                          "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-[0.84rem] transition-[color,border-color,background-color,opacity] duration-300 pointer-coarse:h-11",
                          isLit || isPinned
                            ? "border-signal bg-signal/10 text-foreground"
                            : "border-hairline text-ink-soft hover:border-foreground/30 hover:text-foreground",
                          highlight !== null && !isLit && !isPinned && "opacity-55",
                        )}
                      >
                        <DepthGlyph depth={tech.depth} className={isLit || isPinned ? "text-signal" : "text-current"} />
                        <span className="text-foreground/90">{tech.name}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <p aria-live="polite" className="mt-2 min-h-[2.75rem] text-sm leading-relaxed text-muted-foreground">
          {pinnedTech ? (
            <>
              <span className="text-foreground">{pinnedTech.name}</span>
              {pinnedTech.projects.length > 0
                ? ` is evidenced in ${pinnedTech.projects.map((p) => p.title).join(", ")}.`
                : " has no linked case study yet."}
            </>
          ) : (
            "Select a technology to trace where else it appears."
          )}
        </p>
      </div>

      {/* Case studies */}
      <div className="mt-6 border-t border-hairline pt-6">
        <h4 className="label-mono">Case studies in this system</h4>
        <ul className="mt-4 flex flex-wrap gap-2">
          {system.projects.map((project) => {
            const lit = litProjects.has(project.slug);
            return (
              <li key={project.slug}>
                <Link
                  href={`/projects/${project.slug}`}
                  data-cursor="view"
                  data-cursor-label="Open"
                  className={cn(
                    "group/chip inline-flex h-10 items-center gap-2 rounded-full border pl-4 pr-3 text-sm transition-[color,border-color,background-color,opacity] duration-300 pointer-coarse:h-11",
                    lit
                      ? "border-signal bg-signal/10 text-foreground"
                      : "border-foreground/15 text-foreground hover:border-foreground/40 hover:bg-foreground/5",
                    highlighted && !lit && "opacity-45",
                  )}
                >
                  {project.title}
                  <ArrowUpRight
                    aria-hidden
                    className="size-3.5 opacity-60 transition-transform duration-300 group-hover/chip:-translate-y-px group-hover/chip:translate-x-px group-hover/chip:opacity-100"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Interconnections */}
      {connections.length > 0 ? (
        <div className="mt-8 border-t border-hairline pt-6">
          <h4 className="label-mono">Connected systems</h4>
          <ul className="mt-3 divide-y divide-hairline">
            {connections.map((c) => {
              const other = universe.systems[c.other];
              const parts = [
                c.sharedTech.length ? `${c.sharedTech.length} shared ${c.sharedTech.length === 1 ? "technology" : "technologies"}` : null,
                c.sharedProjects.length
                  ? `${c.sharedProjects.length} shared case ${c.sharedProjects.length === 1 ? "study" : "studies"}`
                  : null,
              ].filter(Boolean);
              return (
                <li key={other.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(other.index)}
                    className="group/conn flex min-h-11 w-full items-center gap-3 py-2.5 text-left"
                  >
                    <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ backgroundColor: other.color }} />
                    <span className="min-w-0 flex-1 text-sm text-foreground transition-colors group-hover/conn:text-signal">
                      {other.label}
                    </span>
                    <span className="shrink-0 text-right font-mono text-[0.62rem] uppercase tracking-[0.14em] text-muted-foreground">
                      {parts.join(" · ")}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
