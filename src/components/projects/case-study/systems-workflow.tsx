"use client";

import { useEffect, useRef, useState } from "react";
import type { Project } from "@/content";
import { ArchitectureDiagram } from "@/components/projects/architecture-diagram";
import { cn } from "@/lib/utils";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Systems edition: "how it runs" scrollytelling. The steps scroll naturally on the left; the
 * architecture drawing stays pinned (CSS sticky, no scroll hijacking) on the right and lights up
 * the components involved in the step being read. Each step also names those components as
 * text, which is the accessible version (the pinned drawing is decorative here).
 * Below `lg` there is no pinned drawing: the component chips carry the mapping.
 */
export function SystemsWorkflow({ project, nodeMap }: { project: Project; nodeMap: string[][] }) {
  const [active, setActive] = useState(0);
  const stepRefs = useRef<(HTMLLIElement | null)[]>([]);
  const label = (id: string) => project.architecture.nodes.find((n) => n.id === id)?.label ?? id;

  useEffect(() => {
    const els = stepRefs.current.filter((el): el is HTMLLIElement => el !== null);
    if (els.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.step ?? 0));
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-12">
      <div>
        <h3 className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-foreground">Run sequence</h3>
        <ol className="mt-6">
          {project.workflow.map((step, i) => {
            const on = i === active;
            return (
              <li
                key={step.title}
                ref={(el) => {
                  stepRefs.current[i] = el;
                }}
                data-step={i}
                aria-current={on ? "step" : undefined}
                className="relative border-l border-hairline pb-12 pl-8 last:pb-0 lg:min-h-[52vh] lg:last:min-h-0"
              >
                <span
                  aria-hidden
                  className={cn(
                    "absolute -left-px top-0 h-full w-px origin-top bg-[var(--project-accent)] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]",
                    on || i < active ? "scale-y-100" : "scale-y-0",
                  )}
                />
                <span
                  aria-hidden
                  className={cn(
                    "absolute -left-[5px] top-1 size-[9px] rounded-full border transition-colors duration-500",
                    on
                      ? "border-[var(--project-accent)] bg-[var(--project-accent)] shadow-[0_0_14px_var(--project-accent)]"
                      : "border-hairline bg-background",
                  )}
                />
                <p className="font-mono text-[0.66rem] uppercase tracking-[0.2em] text-muted-foreground">
                  Step <span className={cn("tabular-nums", on && "text-[var(--accent-ink)]")}>{pad(i + 1)}</span> / {pad(project.workflow.length)}
                </p>
                <h4
                  className={cn(
                    "mt-2 text-xl font-medium transition-colors duration-500 md:text-2xl",
                    on ? "text-foreground" : "text-foreground/70",
                  )}
                >
                  {step.title}
                </h4>
                <p className="mt-3 max-w-xl leading-relaxed text-ink-soft">{step.detail}</p>
                {nodeMap[i]?.length ? (
                  <div className="mt-4">
                    <p className="sr-only">Components involved:</p>
                    <ul className="flex flex-wrap gap-1.5">
                      {nodeMap[i].map((id) => (
                        <li
                          key={id}
                          className={cn(
                            "rounded-md border px-2 py-1 font-mono text-[0.64rem] uppercase tracking-[0.1em] transition-colors duration-500",
                            on ? "border-[var(--project-accent)]/60 text-foreground" : "border-hairline text-muted-foreground",
                          )}
                        >
                          {label(id)}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>
      <div className="hidden lg:block">
        <div className="sticky top-28">
          <div className="mat-brushed rounded-2xl p-2">
            <div className="flex items-center justify-between px-3 pt-1 pb-3">
              <span className="flex items-center gap-2 font-mono text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">
                <span aria-hidden className="size-1.5 animate-pulse-soft rounded-full bg-[var(--project-accent)]" />
                Live trace · step {pad(active + 1)}
              </span>
              <span className="truncate pl-4 font-mono text-[0.6rem] uppercase tracking-[0.2em] text-foreground/80">
                {project.workflow[active]?.title}
              </span>
            </div>
            <ArchitectureDiagram
              architecture={project.architecture}
              accent={project.accent}
              activeNodes={nodeMap[active]}
              presentation="figure"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
