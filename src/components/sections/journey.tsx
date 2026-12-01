"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { GraduationCap, Users } from "lucide-react";
import { gsap } from "@/components/motion/smooth-scroll";
import { profile, type EducationEntry, type LeadershipRole } from "@/content";
import { cn } from "@/lib/utils";

/**
 * 08 · Journey: a split-screen. Leadership climbs a vertical "ascent" ladder
 * (oldest rung at the bottom, current role on top) with a scroll-scrubbed
 * climb line; education sits as layered frosted plates. A parallel timeline
 * band above shows both tracks on one year axis. All facts from `profile`.
 */

/* -------------------------------------------------------------------------- */
/*  Period parsing (for the parallel timeline band)                            */
/* -------------------------------------------------------------------------- */

/** Separator in periods like "Jun 2024 – Jun 2025" (en dash, em dash or hyphen). */
const PERIOD_SEP = /\s*[–—-]\s*/;

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** "Jul 2026" → 2026.5; "2023" → 2023 (or mid-year when `mid`). */
function parsePoint(s: string, mid = false): number | null {
  const m = s.trim().match(/^(?:([A-Za-z]{3})[a-z]*\s+)?(\d{4})$/);
  if (!m) return null;
  const year = Number(m[2]);
  if (m[1]) {
    const mi = MONTHS.indexOf(m[1].toLowerCase());
    return year + (mi >= 0 ? mi / 12 : 0);
  }
  return mid ? year + 0.5 : year;
}

interface Span {
  start: number;
  end: number | null; // null = ongoing ("Present")
  point: boolean;
}

function parsePeriod(period: string): Span | null {
  const parts = period.split(PERIOD_SEP);
  if (parts.length === 1) {
    const p = parsePoint(parts[0], true);
    return p === null ? null : { start: p, end: p, point: true };
  }
  const start = parsePoint(parts[0]);
  if (start === null) return null;
  if (/present/i.test(parts[1])) return { start, end: null, point: false };
  const end = parsePoint(parts[1]);
  return end === null ? null : { start, end, point: false };
}

const shortCredential = (c: string) => c.split(/[,·]/)[0].trim();

interface LaneItem {
  label: string;
  span: Span | null;
  current: boolean;
}

function Lane({
  name,
  items,
  tone,
  min,
  max,
}: {
  name: string;
  items: LaneItem[];
  tone: "cobalt" | "signal";
  min: number;
  max: number;
}) {
  const pct = (v: number) => `${((v - min) / (max - min)) * 100}%`;
  return (
    <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[8rem_minmax(0,1fr)]">
      <span className="font-mono text-[0.6rem] tracking-[0.16em] text-muted-foreground uppercase">{name}</span>
      <div className="relative h-11">
        <span className="absolute inset-x-0 top-1/2 h-px bg-hairline" />
        {items.map((it, i) => {
          if (!it.span) return null;
          const { start, end, point } = it.span;
          if (point) {
            return (
              <span key={i} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: pct(start) }}>
                <span className={cn("block size-2.5 rotate-45 border", tone === "cobalt" ? "border-cobalt bg-background" : "border-signal bg-background")} />
                <span className="absolute top-3.5 left-1/2 hidden -translate-x-1/2 font-mono text-[0.58rem] whitespace-nowrap text-muted-foreground sm:block">
                  {it.label}
                </span>
              </span>
            );
          }
          const stop = end ?? Math.min(max, start + 0.6);
          return (
            <span
              key={i}
              data-j-bar
              className={cn(
                "absolute top-1/2 h-2.5 -translate-y-1/2 origin-left rounded-full",
                tone === "cobalt" ? "bg-cobalt/80" : "bg-signal/80",
                end === null && "bg-gradient-to-r from-signal to-transparent",
                it.current && "shadow-[0_0_16px_color-mix(in_oklab,var(--signal)_70%,transparent)]",
              )}
              style={{ left: pct(start), width: `calc(${pct(stop)} - ${pct(start)} - 2px)` }}
            >
              <span className="absolute -top-5 left-0 hidden max-w-full truncate font-mono text-[0.58rem] whitespace-nowrap text-foreground/80 sm:block">
                {it.label}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

function TimelineBand({ education, leadership }: { education: EducationEntry[]; leadership: LeadershipRole[] }) {
  const edu: LaneItem[] = education.map((e) => ({ label: shortCredential(e.credential), span: parsePeriod(e.period), current: false }));
  const lead: LaneItem[] = leadership.map((r) => ({ label: r.role, span: parsePeriod(r.period), current: Boolean(r.current) }));
  const spans = [...edu, ...lead].map((x) => x.span).filter((s): s is Span => s !== null);
  if (!spans.length) return null;
  const min = Math.floor(Math.min(...spans.map((s) => s.start)));
  // Axis ends at the last known date; ongoing roles fade out toward it rather than extending it.
  const max = Math.max(min + 1, Math.ceil(Math.max(...spans.map((s) => s.end ?? s.start))));
  const pct = (v: number) => `${((v - min) / (max - min)) * 100}%`;
  const years = Array.from({ length: max - min + 1 }, (_, i) => min + i);

  return (
    <div aria-hidden className="rounded-2xl border border-hairline bg-[color-mix(in_oklab,var(--surface)_60%,transparent)] px-4 py-5 sm:px-6">
      <div className="space-y-4">
        <Lane name="Education" items={edu} tone="cobalt" min={min} max={max} />
        <Lane name="Leadership" items={lead} tone="signal" min={min} max={max} />
      </div>
      <div className="mt-3 grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3 sm:grid-cols-[8rem_minmax(0,1fr)]">
        <span />
        <div className="relative h-5 border-t border-foreground/20">
          {years.map((y) => (
            <span
              key={y}
              className="absolute top-0 -translate-x-1/2 pt-1.5 font-mono text-[0.6rem] text-muted-foreground tabular-nums"
              style={{ left: pct(y) }}
            >
              <span className="absolute top-0 left-1/2 h-1.5 w-px bg-foreground/30" />
              {/* Short labels on phones */}
              <span className="sm:hidden">’{String(y).slice(2)}</span>
              <span className="hidden sm:inline">{y}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Ascent ladder                                                              */
/* -------------------------------------------------------------------------- */

function groupByOrg(roles: LeadershipRole[]): { org: string; roles: LeadershipRole[] }[] {
  const map = new Map<string, LeadershipRole[]>();
  for (const r of roles) map.set(r.org, [...(map.get(r.org) ?? []), r]);
  return [...map.entries()].map(([org, list]) => ({ org, roles: list }));
}

function Ascent({ org, roles }: { org: string; roles: LeadershipRole[] }) {
  const n = roles.length;
  const chronological = [...roles].reverse();
  return (
    <div>
      <h4 className="display text-[clamp(1.8rem,3.2vw,2.75rem)] leading-[1.02] text-foreground">{org}</h4>
      <p className="mt-2 font-mono text-xs leading-relaxed text-muted-foreground">
        {chronological.map((r, i) => (
          <span key={r.role}>
            {r.role}
            {i < n - 1 ? (
              <>
                <span aria-hidden> → </span>
                <span className="sr-only"> then </span>
              </>
            ) : null}
          </span>
        ))}
      </p>

      <div className="relative mt-10 pl-12 sm:pl-16" data-j-ladder>
        {/* Ladder rails + the climb line (scrubbed bottom → top) */}
        <span aria-hidden className="absolute top-0 bottom-0 left-3 w-px bg-hairline sm:left-4" />
        <span aria-hidden className="absolute top-0 bottom-0 left-7 w-px bg-hairline sm:left-9" />
        <span
          aria-hidden
          data-j-climb
          className="absolute top-0 bottom-0 left-3 w-[3px] -translate-x-px origin-bottom rounded-full bg-gradient-to-t from-cobalt via-signal to-signal shadow-[0_0_14px_color-mix(in_oklab,var(--signal)_70%,transparent)] sm:left-4"
        />
        <ol aria-label={`${org} roles, most recent first`} className="relative space-y-5">
          {roles.map((r, i) => {
            const rung = n - i; // 1 = first role held (bottom)
            return (
              <li
                key={`${r.role}-${r.period}`}
                aria-current={r.current ? "true" : undefined}
                data-j-rung
                className="relative"
                style={{ marginRight: `calc(${i} * clamp(0.75rem, 4vw, 3.5rem))` }}
              >
                {/* Rung bar across the rails */}
                <span aria-hidden className={cn("absolute top-1/2 -left-12 h-px w-9 sm:-left-16 sm:w-12", r.current ? "bg-signal" : "bg-foreground/30")} />
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-1/2 -left-[2.65rem] size-3 -translate-y-1/2 rounded-full border-2 sm:-left-[3.6rem]",
                    r.current ? "border-signal bg-signal shadow-[0_0_0_5px_color-mix(in_oklab,var(--signal)_18%,transparent)]" : "border-foreground/40 bg-background",
                  )}
                />
                <div
                  className={cn(
                    "relative overflow-hidden rounded-2xl border p-5 sm:p-6",
                    r.current
                      ? "border-signal/50 bg-[linear-gradient(120deg,color-mix(in_oklab,var(--signal)_14%,var(--surface)),var(--surface))] shadow-[0_30px_80px_-40px_color-mix(in_oklab,var(--signal)_60%,transparent)]"
                      : "mat-brushed",
                  )}
                >
                  <span
                    aria-hidden
                    className="display-grotesk text-outline pointer-events-none absolute -right-2 -bottom-3 text-[3.75rem] leading-none opacity-35 select-none sm:-bottom-4 sm:text-[5.5rem] sm:opacity-60"
                  >
                    {String(rung).padStart(2, "0")}
                  </span>
                  <div className="relative flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <p className="font-mono text-[0.62rem] tracking-[0.16em] text-muted-foreground uppercase">
                      Rung {String(rung).padStart(2, "0")} of {String(n).padStart(2, "0")}
                    </p>
                    {r.current ? (
                      <span className="inline-flex h-7 items-center gap-2 rounded-full border border-signal/50 px-3 font-mono text-[0.62rem] tracking-[0.16em] text-signal uppercase">
                        <span aria-hidden className="size-1.5 animate-pulse-soft rounded-full bg-signal" />
                        Current
                      </span>
                    ) : null}
                  </div>
                  <p className={cn("relative mt-3 display-grotesk", r.current ? "text-[clamp(1.6rem,3vw,2.5rem)] text-foreground" : "text-[clamp(1.25rem,2.2vw,1.75rem)] text-ink-soft")}>
                    {r.role}
                  </p>
                  <p className="relative mt-2 font-mono text-xs text-muted-foreground tabular-nums">{r.period}</p>
                </div>
              </li>
            );
          })}
        </ol>
        <p aria-hidden className="mt-4 font-mono text-[0.6rem] tracking-[0.16em] text-muted-foreground uppercase">
          ↑ Climb · {chronological[0]?.period.split(PERIOD_SEP)[0]}
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Education plates                                                           */
/* -------------------------------------------------------------------------- */

function EducationPlates({ entries }: { entries: EducationEntry[] }) {
  return (
    <ol aria-label="Education, most recent first" className="relative">
      {entries.map((e, i) => {
        const lead = i === 0;
        return (
          <li
            key={`${e.institution}-${e.period}`}
            data-j-plate
            className={cn(
              "relative",
              i > 0 && "-mt-4 sm:-mt-5",
              // Layered offsets: each older plate steps right and sits behind.
              i === 1 && "ml-4 sm:ml-[12%]",
              i >= 2 && "ml-8 sm:ml-[24%]",
            )}
            style={{ zIndex: entries.length - i }}
          >
            <div
              className={cn(
                "relative overflow-hidden rounded-[1.4rem] border",
                lead
                  ? "mat-frost border-cobalt/40 bg-[color-mix(in_oklab,var(--surface-2)_94%,transparent)] p-6 shadow-[0_50px_100px_-50px_color-mix(in_oklab,var(--cobalt)_70%,transparent)] sm:p-9"
                  : "mat-brushed px-5 pt-9 pb-5 shadow-[0_-20px_40px_-20px_rgb(0_0_0/0.6)] sm:px-6 sm:pt-10 sm:pb-6",
              )}
            >
              {lead ? (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_90%_0%,color-mix(in_oklab,var(--cobalt)_28%,transparent),transparent_70%)]"
                />
              ) : null}
              <div className="relative flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                <p className="font-mono text-[0.65rem] tracking-[0.16em] text-muted-foreground uppercase tabular-nums">{e.period}</p>
                {e.score ? (
                  <p
                    className={cn(
                      "rounded-full border px-3 py-1 font-mono text-xs tabular-nums",
                      lead ? "border-cobalt/50 text-foreground" : "border-hairline text-ink-soft",
                    )}
                  >
                    {e.score}
                  </p>
                ) : null}
              </div>
              <h4
                className={cn(
                  "relative mt-4 leading-[1.04] text-foreground",
                  lead ? "display text-[clamp(2rem,3.6vw,3.25rem)]" : "display text-[clamp(1.4rem,2.2vw,1.9rem)]",
                )}
              >
                {e.institution}
              </h4>
              <p className={cn("relative mt-2", lead ? "text-lg text-ink-soft" : "text-[0.95rem] text-ink-soft")}>{e.credential}</p>
              {e.location ? <p className="relative mt-3 font-mono text-xs text-muted-foreground">{e.location}</p> : null}
              {lead ? (
                <p
                  aria-hidden
                  className="display-grotesk text-outline pointer-events-none relative mt-6 text-[clamp(3rem,7vw,6rem)] leading-none whitespace-nowrap select-none"
                >
                  {shortCredential(e.credential)}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* -------------------------------------------------------------------------- */
/*  Section                                                                    */
/* -------------------------------------------------------------------------- */

export function Journey() {
  const rootRef = useRef<HTMLElement>(null);
  const orgs = groupByOrg(profile.leadership);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // The climb line rises rung by rung as the ladder scrolls through.
        root.querySelectorAll<HTMLElement>("[data-j-ladder]").forEach((ladder) => {
          gsap.fromTo(
            ladder.querySelector("[data-j-climb]"),
            { scaleY: 0 },
            { scaleY: 1, ease: "none", scrollTrigger: { trigger: ladder, start: "top 75%", end: "bottom 55%", scrub: 0.6 } },
          );
          // Rungs arrive bottom-first (oldest role first).
          const rungs = gsap.utils.toArray<HTMLElement>(ladder.querySelectorAll("[data-j-rung]")).reverse();
          gsap.from(rungs, {
            y: 40,
            opacity: 0,
            duration: 0.9,
            ease: "expo.out",
            stagger: 0.14,
            scrollTrigger: { trigger: ladder, start: "top 80%", once: true },
          });
        });
        gsap.fromTo(
          "[data-j-bar]",
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            stagger: 0.08,
            scrollTrigger: { trigger: "[data-j-band]", start: "top 90%", end: "bottom 55%", scrub: 0.6 },
          },
        );
        gsap.from("[data-j-plate]", {
          x: 48,
          opacity: 0,
          duration: 1,
          ease: "expo.out",
          stagger: 0.12,
          scrollTrigger: { trigger: "[data-j-plates]", start: "top 80%", once: true },
        });
        gsap.fromTo(
          "[data-j-ghost]",
          { yPercent: 10 },
          { yPercent: -25, ease: "none", scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: true } },
        );
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={rootRef} id="journey" aria-labelledby="journey-title" className="relative isolate scroll-mt-20 overflow-hidden py-24 md:py-36">
      {/* Cobalt split light: left (leadership) and right (education) */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent,color-mix(in_oklab,var(--background)_84%,transparent)_8%,color-mix(in_oklab,var(--background)_88%,transparent)_92%,transparent)]" />
        <div className="absolute inset-0 bg-[radial-gradient(40%_50%_at_15%_70%,color-mix(in_oklab,var(--signal)_10%,transparent),transparent_70%),radial-gradient(45%_50%_at_85%_45%,color-mix(in_oklab,var(--cobalt)_16%,transparent),transparent_70%)]" />
        <div className="absolute inset-y-0 left-1/2 hidden w-px bg-gradient-to-b from-transparent via-hairline to-transparent lg:block" />
      </div>

      <div className="container-wide">
        {/* ---------- Header ---------- */}
        <div className="relative">
          <p
            aria-hidden
            data-j-ghost
            className="display-grotesk text-outline pointer-events-none absolute -top-[0.2em] left-[-0.04em] text-[clamp(5rem,20vw,21rem)] leading-none whitespace-nowrap opacity-40 select-none"
          >
            Ascent
          </p>
          <p className="label-mono relative flex items-center gap-3">
            <span className="text-signal">08</span>
            <span aria-hidden className="h-px w-8 bg-signal/40" />
            <span>Journey</span>
          </p>
          <h2 id="journey-title" className="display-grotesk relative mt-6 max-w-[14ch] text-[clamp(2.4rem,7vw,7rem)] text-foreground">
            Learning and leading,{" "}
            <em className="display font-normal tracking-[-0.03em] text-signal normal-case italic">in parallel.</em>
          </h2>
        </div>

        {/* ---------- Parallel timeline ---------- */}
        <div data-j-band className="mt-12 md:mt-16">
          <TimelineBand education={profile.education} leadership={profile.leadership} />
        </div>

        {/* ---------- Split screen ---------- */}
        <div className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-16 md:mt-20 lg:grid-cols-2 lg:gap-x-20">
          <section aria-labelledby="journey-leadership" className="min-w-0">
            <TrackHead id="journey-leadership" index="A" title="Leadership" icon={<Users className="size-4" aria-hidden />} />
            <div className="mt-10 space-y-16">
              {orgs.map((o) => (
                <Ascent key={o.org} org={o.org} roles={o.roles} />
              ))}
            </div>
          </section>

          <section aria-labelledby="journey-education" className="min-w-0">
            <TrackHead id="journey-education" index="B" title="Education" icon={<GraduationCap className="size-4" aria-hidden />} />
            <div data-j-plates className="mt-10">
              <EducationPlates entries={profile.education} />
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}

function TrackHead({ id, index, title, icon }: { id: string; index: string; title: string; icon: ReactNode }) {
  return (
    <div className="flex items-center gap-4 border-b border-hairline pb-5">
      <span className="grid size-11 place-items-center rounded-full border border-signal/30 text-signal">{icon}</span>
      <div>
        <p className="label-mono text-[0.6rem]">Track {index}</p>
        <h3 id={id} className="display-grotesk mt-1 text-2xl text-foreground md:text-3xl">
          {title}
        </h3>
      </div>
    </div>
  );
}
