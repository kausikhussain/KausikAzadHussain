"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion, useScroll, useSpring } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Section } from "@/components/layout/section";
import { DURATION, EASE_OUT_EXPO, Reveal } from "@/components/motion/reveal";
import { getProject, profile, type Achievement, type Project } from "@/content";
import { cn } from "@/lib/utils";

type Standing = Achievement["standing"];

/** Exact public wording for each standing. Never upgrade a participant. */
const STANDING_LABEL: Record<Standing, string> = {
  "national-finalist": "National Finalist",
  finalist: "Finalist",
  participant: "Participant",
  milestone: "Milestone",
};

/** Visually distinct but restrained: finalists carry the signal accent, participation is neutral. */
const STANDING_PILL: Record<Standing, string> = {
  "national-finalist": "border-signal/50 bg-signal/10 text-signal",
  finalist: "border-signal/40 text-signal",
  participant: "border-hairline text-muted-foreground",
  milestone: "border-dashed border-foreground/25 text-ink-soft",
};

function Marker({ standing }: { standing: Standing }) {
  const reduce = useReducedMotion();
  const shape = (() => {
    switch (standing) {
      case "national-finalist":
        return (
          <span className="grid size-4 place-items-center rounded-full border border-signal/60 bg-background">
            <span className="size-2 rounded-full bg-signal" />
          </span>
        );
      case "finalist":
        return <span className="size-2.5 rounded-full bg-signal ring-4 ring-background" />;
      case "participant":
        return <span className="size-2.5 rounded-full border border-muted-foreground bg-background ring-4 ring-background" />;
      case "milestone":
        return <span className="size-2 rotate-45 border border-foreground/50 bg-background ring-4 ring-background" />;
    }
  })();
  if (reduce) return <span className="grid size-4 place-items-center">{shape}</span>;
  return (
    <motion.span
      className="grid size-4 place-items-center"
      initial={{ scale: 0.3, opacity: 0 }}
      whileInView={{ scale: 1, opacity: 1 }}
      viewport={{ once: true, margin: "0px 0px -30% 0px" }}
      transition={{ duration: DURATION.base, ease: EASE_OUT_EXPO }}
    >
      {shape}
    </motion.span>
  );
}

/** Groups by year (newest first) while keeping the curated order inside each year. */
function groupByYear(items: Achievement[]): { year: string; items: Achievement[] }[] {
  const map = new Map<string, Achievement[]>();
  for (const a of items) map.set(a.year, [...(map.get(a.year) ?? []), a]);
  return [...map.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([year, list]) => ({ year, items: list }));
}

function Row({ achievement, showYear }: { achievement: Achievement; showYear: boolean }) {
  const label = STANDING_LABEL[achievement.standing];
  const project: Pick<Project, "slug" | "title"> | undefined = achievement.projectSlug
    ? getProject(achievement.projectSlug)
    : undefined;
  const headingId = `achievement-${achievement.id}`;
  const showTitle = achievement.title.trim().toLowerCase() !== label.toLowerCase();

  return (
    <li
      data-standing={achievement.standing}
      className="relative grid grid-cols-[1.5rem_1fr] gap-x-4 md:grid-cols-[7rem_2.5rem_1fr] md:gap-x-6"
    >
      {/* Year column (desktop) */}
      <div className="hidden md:block" aria-hidden>
        {showYear ? (
          <span className="display block pt-1 text-5xl leading-none text-foreground">{achievement.year}</span>
        ) : null}
      </div>

      {/* Marker on the spine */}
      <div className="relative z-10 flex justify-center pt-2">
        <Marker standing={achievement.standing} />
      </div>

      <Reveal y={16} className="border-b border-hairline pb-10 md:pb-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
          <div className="min-w-0">
            <p className="label-mono md:sr-only">{achievement.year}</p>
            <h3 id={headingId} className="display mt-2 text-[clamp(1.75rem,3.4vw,2.6rem)] leading-[1.02] text-foreground">
              {achievement.event}
            </h3>
            {showTitle ? <p className="mt-2 text-base text-ink-soft">{achievement.title}</p> : null}
          </div>
          <p className="shrink-0">
            <span className="sr-only">Standing: </span>
            <span
              data-testid="standing-label"
              className={cn(
                "inline-flex h-7 items-center rounded-full border px-3 font-mono text-[0.68rem] uppercase tracking-[0.16em]",
                STANDING_PILL[achievement.standing],
              )}
            >
              {label}
            </span>
          </p>
        </div>

        <p className="mt-4 max-w-2xl text-[0.95rem] leading-relaxed text-muted-foreground">{achievement.detail}</p>

        {project || achievement.link ? (
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
            {project ? (
              <Link
                href={`/projects/${project.slug}`}
                className="group/link inline-flex min-h-10 items-center gap-2 text-sm text-foreground underline decoration-hairline underline-offset-[6px] transition-colors hover:decoration-signal"
              >
                Case study: {project.title}
                <ArrowRight
                  aria-hidden
                  className="size-3.5 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/link:translate-x-1"
                />
              </Link>
            ) : null}
            {achievement.link ? (
              <a
                href={achievement.link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group/link inline-flex min-h-10 items-center gap-2 text-sm text-foreground underline decoration-hairline underline-offset-[6px] transition-colors hover:decoration-signal"
              >
                {achievement.link.label}
                <span className="sr-only"> (opens in a new tab)</span>
                <ArrowUpRight
                  aria-hidden
                  className="size-3.5 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5"
                />
              </a>
            ) : null}
          </div>
        ) : null}
      </Reveal>
    </li>
  );
}

export function Achievements() {
  const listRef = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start 80%", "end 55%"] });
  const drawn = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 });

  const groups = groupByYear(profile.achievements);

  return (
    <Section id="achievements" index="07" eyebrow="Recognition" title="Where the work was tested.">
      <div className="relative">
        {/* Spine: hairline track + a signal line that draws in with scroll */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-3 w-px -translate-x-1/2 bg-hairline md:left-[calc(7rem+1.5rem+1.25rem)]"
        />
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-3 w-px origin-top -translate-x-1/2 bg-signal/70 md:left-[calc(7rem+1.5rem+1.25rem)]"
          style={{ scaleY: reduce ? 1 : drawn }}
        />

        <ol ref={listRef} aria-label="Hackathons, finals and milestones" className="relative space-y-10 md:space-y-12">
          {groups.flatMap((group) =>
            group.items.map((a, i) => <Row key={a.id} achievement={a} showYear={i === 0} />),
          )}
        </ol>
      </div>
    </Section>
  );
}
