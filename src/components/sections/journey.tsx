"use client";

import { useRef, type ReactNode } from "react";
import { motion, useScroll, useSpring, type MotionValue } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { ArrowUp, GraduationCap, Users } from "lucide-react";
import { Section } from "@/components/layout/section";
import { Reveal } from "@/components/motion/reveal";
import { profile, type EducationEntry, type LeadershipRole } from "@/content";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  Track shell with a scroll-drawn spine                                      */
/* -------------------------------------------------------------------------- */

function Track({
  id,
  index,
  title,
  icon,
  drawn,
  children,
}: {
  id: string;
  index: string;
  title: string;
  icon: ReactNode;
  drawn: MotionValue<number> | null;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="min-w-0">
      <Reveal className="flex items-center gap-3 border-b border-hairline pb-5">
        <span className="grid size-10 place-items-center rounded-full border border-hairline text-ink-soft">{icon}</span>
        <div>
          <p className="label-mono">Track {index}</p>
          <h3 id={id} className="display mt-1 text-3xl text-foreground md:text-4xl">
            {title}
          </h3>
        </div>
      </Reveal>
      <div className="relative mt-10">
        <div aria-hidden className="pointer-events-none absolute inset-y-0 left-[0.6875rem] w-px bg-hairline" />
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-[0.6875rem] w-px origin-top bg-signal/70"
          style={{ scaleY: drawn ?? 1 }}
        />
        {children}
      </div>
    </section>
  );
}

function Node({ active }: { active?: boolean }) {
  return (
    <span aria-hidden className="relative z-10 grid size-[1.375rem] shrink-0 place-items-center rounded-full bg-background">
      <span
        className={cn(
          "rounded-full",
          active ? "size-2.5 bg-signal shadow-[0_0_0_4px_color-mix(in_oklab,var(--signal)_18%,transparent)]" : "size-2 border border-foreground/50",
        )}
      />
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Education                                                                  */
/* -------------------------------------------------------------------------- */

function EducationList({ entries }: { entries: EducationEntry[] }) {
  return (
    <ol aria-label="Education, most recent first" className="space-y-12">
      {entries.map((e, i) => (
        <li key={`${e.institution}-${e.period}`} className="grid grid-cols-[1.375rem_1fr] gap-x-5">
          <div className="pt-1">
            <Node active={i === 0} />
          </div>
          <Reveal y={16} delay={i * 0.06}>
            <p className="label-mono tabular-nums">{e.period}</p>
            <h4 className="display mt-2 text-[clamp(1.6rem,3vw,2.25rem)] leading-[1.05] text-foreground">
              {e.institution}
            </h4>
            <p className="mt-2 text-base text-ink-soft">{e.credential}</p>
            {e.location || e.score ? (
              <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs text-muted-foreground">
                {e.location ? <span>{e.location}</span> : null}
                {e.location && e.score ? <span aria-hidden>·</span> : null}
                {e.score ? <span className="text-foreground/80">{e.score}</span> : null}
              </p>
            ) : null}
          </Reveal>
        </li>
      ))}
    </ol>
  );
}

/* -------------------------------------------------------------------------- */
/*  Leadership ladder                                                          */
/* -------------------------------------------------------------------------- */

/** Groups roles by organisation, keeping content order (most recent first). */
function groupByOrg(roles: LeadershipRole[]): { org: string; roles: LeadershipRole[] }[] {
  const map = new Map<string, LeadershipRole[]>();
  for (const r of roles) map.set(r.org, [...(map.get(r.org) ?? []), r]);
  return [...map.entries()].map(([org, list]) => ({ org, roles: list }));
}

function Ladder({ org, roles }: { org: string; roles: LeadershipRole[] }) {
  const n = roles.length;
  const chronological = [...roles].reverse();
  const listId = `ladder-${org.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <div className="grid grid-cols-[1.375rem_1fr] gap-x-5">
      <div className="pt-1">
        <Node active={roles.some((r) => r.current)} />
      </div>
      <div className="min-w-0">
        <Reveal y={16}>
          <h4 id={listId} className="display text-[clamp(1.6rem,3vw,2.25rem)] leading-[1.05] text-foreground">
            {org}
          </h4>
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
        </Reveal>

        {/* Visual stairs: the most recent role sits on the top rung, furthest along. */}
        <ol aria-label={`${org} roles, most recent first`} className="mt-8 [--step:1rem] sm:[--step:2.25rem]">
          {roles.map((r, i) => {
            const rung = n - i; // 1 = first role held
            return (
              <li
                key={`${r.role}-${r.period}`}
                aria-current={r.current ? "true" : undefined}
                style={{ marginLeft: `calc(${n - 1 - i} * var(--step))` }}
              >
                <Reveal y={14} delay={(n - 1 - i) * 0.12}>
                  <div
                    className={cn(
                      "relative rounded-xl border px-4 py-4 sm:px-5",
                      r.current ? "border-signal/45 bg-signal/[0.07]" : "border-hairline bg-surface/40",
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                      <p className="font-mono text-[0.68rem] uppercase tracking-[0.16em] text-muted-foreground">
                        Rung {String(rung).padStart(2, "0")}
                      </p>
                      {r.current ? (
                        <span className="inline-flex items-center gap-2 font-mono text-[0.68rem] uppercase tracking-[0.16em] text-signal">
                          <span aria-hidden className="size-1.5 animate-pulse-soft rounded-full bg-signal" />
                          Current
                        </span>
                      ) : null}
                    </div>
                    <p className={cn("mt-2 text-xl font-medium", r.current ? "text-foreground" : "text-ink-soft")}>
                      {r.role}
                    </p>
                    <p className="mt-1 font-mono text-xs tabular-nums text-muted-foreground">{r.period}</p>
                  </div>
                  {i < n - 1 ? (
                    <span aria-hidden className="flex h-8 items-center pl-5 text-muted-foreground">
                      <ArrowUp className="size-3.5" />
                    </span>
                  ) : null}
                </Reveal>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Section                                                                    */
/* -------------------------------------------------------------------------- */

export function Journey() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 60%"] });
  const drawn = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 });
  const spine = reduce ? null : drawn;

  const orgs = groupByOrg(profile.leadership);

  return (
    <Section id="journey" index="08" eyebrow="Journey" title="Learning and leading, in parallel.">
      <div ref={ref} className="grid gap-20 lg:grid-cols-2 lg:gap-x-20">
        <Track
          id="journey-education"
          index="A"
          title="Education"
          icon={<GraduationCap className="size-4" aria-hidden />}
          drawn={spine}
        >
          <EducationList entries={profile.education} />
        </Track>
        <Track
          id="journey-leadership"
          index="B"
          title="Leadership"
          icon={<Users className="size-4" aria-hidden />}
          drawn={spine}
        >
          <div className="space-y-14">
            {orgs.map((o) => (
              <Ladder key={o.org} org={o.org} roles={o.roles} />
            ))}
          </div>
        </Track>
      </div>
    </Section>
  );
}
