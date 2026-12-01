"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { gsap, ScrollTrigger } from "@/components/motion/smooth-scroll";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";
import { KIND_LABEL, type TimelineKind, type TimelineYear } from "./timeline-data";

const KIND_COLOR: Record<TimelineKind, string> = {
  education: "var(--cobalt)",
  leadership: "var(--violet)",
  recognition: "var(--warm)",
};

/**
 * Personal timeline as a spine that draws itself with scroll (GSAP ScrollTrigger, scrubbed).
 * Static markup is the final state (full line, lit nodes), so no-JS and reduced motion read
 * correctly; the animated version dims nodes until the line reaches them.
 */
export function TimelineSpine({ years }: { years: TimelineYear[] }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const root = rootRef.current;
    if (reduce || !root) return;
    const ctx = gsap.context(() => {
      const spine = root.querySelector<HTMLElement>("[data-spine]");
      const fill = root.querySelector<HTMLElement>("[data-spine-fill]");
      if (spine && fill) {
        gsap.fromTo(
          fill,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: "none",
            scrollTrigger: { trigger: spine, start: "top 72%", end: "bottom 72%", scrub: 0.6 },
          },
        );
      }
      root.querySelectorAll<HTMLElement>("[data-node]").forEach((node) => {
        node.dataset.lit = "false";
        ScrollTrigger.create({
          trigger: node,
          start: "top 72%",
          onEnter: () => (node.dataset.lit = "true"),
          onLeaveBack: () => (node.dataset.lit = "false"),
        });
      });
      root.querySelectorAll<HTMLElement>("[data-entry]").forEach((entry) => {
        gsap.from(entry, {
          autoAlpha: 0,
          x: 28,
          duration: 1,
          ease: "expo.out",
          scrollTrigger: { trigger: entry, start: "top 88%", once: true },
        });
      });
    }, root);
    return () => ctx.revert();
  }, [reduce]);

  const counts = years
    .flatMap((y) => y.entries)
    .reduce<Record<TimelineKind, number>>(
      (acc, e) => ({ ...acc, [e.kind]: acc[e.kind] + 1 }),
      { education: 0, leadership: 0, recognition: 0 },
    );
  const first = years[0]?.year;
  const last = years[years.length - 1]?.year;

  return (
    <div ref={rootRef}>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 border-b border-hairline pb-6">
        <div>
          <p className="label-mono flex items-center gap-3">
            <span className="text-signal">C</span>
            <span aria-hidden className="h-px w-6 bg-hairline" />
            Timeline
          </p>
          <h3 className="display-grotesk mt-5 text-[clamp(2.4rem,7.4vw,7.5rem)] text-foreground">
            Trajectory<span className="text-signal">.</span>
          </h3>
        </div>
        {first !== undefined && last !== undefined ? (
          <p className="display-grotesk text-outline pb-2 text-[clamp(1.6rem,3.4vw,3.4rem)]">
            {first} <span aria-hidden>→</span>
            <span className="sr-only">to</span> {last}
          </p>
        ) : null}
      </div>
      <div className="mt-12 grid gap-12 lg:grid-cols-12 lg:gap-10">
      <div className="lg:col-span-4">
        <div className="lg:sticky lg:top-28">
          <p className="max-w-[34ch] text-base leading-relaxed text-ink-soft">
            Education, leadership and recognition, straight from the record. Hackathon standings are stated exactly.
          </p>
          <ul className="mt-6 space-y-2.5">
            {(Object.keys(KIND_LABEL) as TimelineKind[]).map((kind) => (
              <li key={kind} className="flex items-center gap-3 font-mono text-[0.66rem] uppercase tracking-[0.18em] text-muted-foreground">
                <span aria-hidden className="size-2.5 rounded-full" style={{ backgroundColor: KIND_COLOR[kind] }} />
                <span className="text-foreground/85">{KIND_LABEL[kind]}</span>
                <span aria-hidden className="h-px flex-1 bg-hairline" />
                <span>{String(counts[kind]).padStart(2, "0")}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <ol data-spine className="relative lg:col-span-8">
        {/* Spine: track + scroll-drawn fill */}
        <span aria-hidden className="absolute bottom-0 left-2 top-2 w-px bg-hairline md:left-40" />
        <span
          aria-hidden
          data-spine-fill
          className="absolute bottom-0 left-2 top-2 w-px origin-top bg-[linear-gradient(to_bottom,var(--cobalt),var(--signal)_45%,var(--warm))] md:left-40"
        />

        {years.map(({ year, entries }) => (
          <li key={year} className="relative grid pl-9 md:grid-cols-[10rem_minmax(0,1fr)] md:pl-0">
            <div className="pb-4 md:pb-0 md:pr-7 md:text-right">
              <span className="display-grotesk text-outline block text-[2.6rem] leading-none md:sticky md:top-28 md:text-[2.5rem]">
                {year}
              </span>
            </div>
            <ol className="relative space-y-3 pb-14 md:pl-10">
              {entries.map((entry) => (
                <li key={entry.id} data-entry className="relative">
                  <span
                    aria-hidden
                    data-node
                    className="group/node absolute -left-[calc(1.75rem+5px)] top-5 grid size-[11px] place-items-center rounded-full border border-foreground/30 bg-background md:-left-[calc(2.5rem+5px)]"
                  >
                    <span
                      className="size-[5px] rounded-full transition-[transform,opacity] duration-500 group-data-[lit=false]/node:scale-50 group-data-[lit=false]/node:opacity-30"
                      style={{ backgroundColor: KIND_COLOR[entry.kind] }}
                    />
                  </span>
                  <article
                    className={cn(
                      "group rounded-xl border border-hairline bg-background/80 p-4 backdrop-blur-sm transition-colors duration-300 hover:border-foreground/20 md:p-5",
                      entry.kind === "recognition" && "bg-[color-mix(in_oklab,var(--warm)_6%,var(--background)_84%)]",
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                      <p className="flex items-center gap-2 font-mono text-[0.62rem] uppercase tracking-[0.18em] text-muted-foreground">
                        <span aria-hidden className="h-px w-4" style={{ backgroundColor: KIND_COLOR[entry.kind] }} />
                        {KIND_LABEL[entry.kind]}
                        {entry.current ? (
                          <span className="ml-1 rounded-full border border-signal/40 px-2 py-0.5 text-[0.58rem] text-signal">
                            Current
                          </span>
                        ) : null}
                      </p>
                      <p className="font-mono text-[0.66rem] tracking-[0.12em] text-muted-foreground">{entry.period}</p>
                    </div>
                    <h4 className="mt-2.5 text-lg font-medium leading-snug text-foreground md:text-xl">{entry.title}</h4>
                    <p className="mt-0.5 text-sm text-ink-soft">{entry.subtitle}</p>
                    {entry.detail ? (
                      <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-muted-foreground">{entry.detail}</p>
                    ) : null}
                    {entry.href ? (
                      <Link
                        href={entry.href}
                        data-cursor="view"
                        data-cursor-label="Open"
                        className="group/link mt-3 inline-flex min-h-10 items-center gap-1.5 text-sm text-foreground underline decoration-hairline underline-offset-4 transition-colors hover:text-signal hover:decoration-signal"
                      >
                        Read the case study<span className="sr-only"> for {entry.title}</span>
                        <ArrowUpRight aria-hidden className="size-3.5 transition-transform group-hover/link:-translate-y-px group-hover/link:translate-x-px" />
                      </Link>
                    ) : null}
                  </article>
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ol>
      </div>
    </div>
  );
}
