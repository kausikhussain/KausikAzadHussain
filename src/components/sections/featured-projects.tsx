"use client";

import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { ArrowRight, ArrowUpRight, Award } from "lucide-react";
import { Section } from "@/components/layout/section";
import { DURATION, EASE_OUT_EXPO, Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import { ProjectVisual } from "@/components/projects/visuals";
import { ProjectStatusPill } from "@/components/projects/status-badge";
import { ProjectCard } from "@/components/projects/project-card";
import { AskKaiButton } from "@/components/kai/ask-kai-button";
import {
  categoryLabels,
  featuredProjects,
  projects,
  statusLabels,
  type FeatureStatus,
  type Project,
} from "@/content";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  Honest-at-a-glance feature ledger                                          */
/* -------------------------------------------------------------------------- */

const STATUS_ORDER: FeatureStatus[] = ["implemented", "simulated", "prototype", "planned"];

/** Token colour per feature status (mirrors the status badge vocabulary). */
const STATUS_SWATCH: Record<FeatureStatus, string> = {
  implemented: "bg-success",
  simulated: "bg-warning",
  prototype: "bg-signal-2",
  planned: "bg-planned",
};

function countFeaturesByStatus(project: Pick<Project, "features">): Record<FeatureStatus, number> {
  const counts: Record<FeatureStatus, number> = { implemented: 0, simulated: 0, prototype: 0, planned: 0 };
  for (const f of project.features) counts[f.status] += 1;
  return counts;
}

/**
 * A segmented bar + counts showing how much of the project is real code,
 * simulated, prototype or planned. Implemented / simulated / planned are always
 * listed (a zero is information too); prototype only when present.
 */
function FeatureLedger({ project }: { project: Project }) {
  const reduce = useReducedMotion();
  const counts = countFeaturesByStatus(project);
  const total = project.features.length;
  const shown = STATUS_ORDER.filter((s) => s !== "prototype" || counts[s] > 0);
  const summary = shown.map((s) => `${counts[s]} ${statusLabels[s].label.toLowerCase()}`).join(", ");

  if (total === 0) return null;

  return (
    <div>
      <p className="sr-only">
        Feature status: {summary}, out of {total} listed features.
      </p>
      <div aria-hidden className="flex h-1.5 w-full gap-[3px] overflow-hidden rounded-full">
        {STATUS_ORDER.filter((s) => counts[s] > 0).map((s, i) => (
          <motion.span
            key={s}
            className={cn("h-full rounded-full", STATUS_SWATCH[s])}
            style={{ flexGrow: counts[s], flexBasis: 0, transformOrigin: "left" }}
            initial={reduce ? false : { scaleX: 0, opacity: 0 }}
            whileInView={reduce ? undefined : { scaleX: 1, opacity: 1 }}
            viewport={{ once: true, margin: "0px 0px -10% 0px" }}
            transition={{ duration: DURATION.slow, ease: EASE_OUT_EXPO, delay: 0.15 + i * 0.08 }}
          />
        ))}
      </div>
      <ul aria-hidden className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 font-mono text-xs text-muted-foreground">
        {shown.map((s) => (
          <li key={s} className="flex items-center gap-2" title={statusLabels[s].description}>
            <span className={cn("size-1.5 rounded-full", STATUS_SWATCH[s], counts[s] === 0 && "opacity-30")} />
            <span className={cn("tabular-nums", counts[s] > 0 ? "text-foreground" : "text-muted-foreground")}>
              {String(counts[s]).padStart(2, "0")}
            </span>
            <span>{statusLabels[s].label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Building blocks shared by the four editorial layouts                       */
/* -------------------------------------------------------------------------- */

const pad = (n: number) => String(n).padStart(2, "0");

function Kicker({ project, num }: { project: Project; num: string }) {
  return (
    <p className="label-mono flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="flex items-center gap-2 text-foreground">
        <span aria-hidden className="size-1.5 rounded-full" style={{ backgroundColor: project.accent }} />
        <span className="sr-only">Project </span>
        {num}
      </span>
      <span aria-hidden className="h-px w-6 bg-hairline" />
      <span>{project.categories.map((c) => categoryLabels[c]).join(" / ")}</span>
      <span aria-hidden>·</span>
      <span>{project.year}</span>
    </p>
  );
}

function Title({ project, id, className }: { project: Project; id: string; className?: string }) {
  return (
    <h3 id={id} className={cn("display text-[clamp(2.75rem,8vw,5.75rem)] text-foreground", className)}>
      {project.title}
    </h3>
  );
}

function Recognition({ text }: { text: string }) {
  return (
    <p className="flex items-start gap-3 text-sm leading-relaxed text-foreground">
      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border border-signal/40 text-signal">
        <Award className="size-3.5" aria-hidden />
      </span>
      <span>
        <span className="sr-only">Recognition: </span>
        {text}
      </span>
    </p>
  );
}

/** Hairline spec sheet: status, role, team, stack, feature ledger. */
function SpecSheet({ project, className }: { project: Project; className?: string }) {
  const stack = project.stack.flatMap((g) => g.items).slice(0, 5);
  const rows: { term: string; value: ReactNode }[] = [
    { term: "Status", value: <ProjectStatusPill project={project} /> },
    {
      term: "Role",
      value: (
        <span>
          <span className="text-foreground">{project.role.title}</span>
          <span className="mt-1 block text-muted-foreground">{project.role.team}</span>
        </span>
      ),
    },
    {
      term: "Stack",
      value: (
        <ul className="flex flex-wrap gap-1.5">
          {stack.map((item) => (
            <li
              key={item}
              className="rounded-full border border-hairline px-2.5 py-1 font-mono text-[0.7rem] text-ink-soft"
            >
              {item}
            </li>
          ))}
        </ul>
      ),
    },
    { term: "Features", value: <FeatureLedger project={project} /> },
  ];

  return (
    <dl className={cn("border-t border-hairline text-sm", className)}>
      {rows.map((row) => (
        <div
          key={row.term}
          className="grid grid-cols-1 gap-2 border-b border-hairline py-4 sm:grid-cols-[6.5rem_1fr] sm:gap-4"
        >
          <dt className="label-mono pt-1">{row.term}</dt>
          <dd className="min-w-0">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Actions({ project }: { project: Project }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link
        href={`/projects/${project.slug}`}
        className="group/cta inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-foreground/85"
      >
        Read case study
        <span className="sr-only">: {project.title}</span>
        <ArrowRight
          aria-hidden
          className="size-4 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/cta:translate-x-1"
        />
      </Link>
      <AskKaiButton projectSlug={project.slug} projectTitle={project.title} />
    </div>
  );
}

/**
 * Framed figure: hairline panel, crop-mark corners, mono annotations and a
 * caption. The visual itself drifts inside the frame on scroll (parallax mask).
 */
function VisualPanel({
  project,
  num,
  aspect,
  drift,
  className,
}: {
  project: Project;
  num: string;
  aspect: string;
  drift: MotionValue<string> | null;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <figure className={cn("relative", className)}>
      <motion.div
        className={cn(
          "relative overflow-hidden rounded-2xl border border-hairline bg-surface/70",
          aspect,
        )}
        style={{
          backgroundImage: `radial-gradient(120% 90% at 50% 0%, color-mix(in oklab, ${project.accent} 13%, transparent), transparent 70%)`,
        }}
        initial={reduce ? false : { clipPath: "inset(8% 8% 8% 8% round 16px)", opacity: 0 }}
        whileInView={reduce ? undefined : { clipPath: "inset(0% 0% 0% 0% round 16px)", opacity: 1 }}
        viewport={{ once: true, margin: "0px 0px -15% 0px" }}
        transition={{ duration: DURATION.slow, ease: EASE_OUT_EXPO }}
      >
        <motion.div className="absolute inset-x-0 -inset-y-[7%]" style={drift ? { y: drift } : undefined}>
          <ProjectVisual visual={project.visual} accent={project.accent} className="h-full w-full" />
        </motion.div>

        {/* Crop marks */}
        <span aria-hidden className="pointer-events-none absolute left-3 top-3 size-3 border-l border-t border-foreground/40" />
        <span aria-hidden className="pointer-events-none absolute right-3 top-3 size-3 border-r border-t border-foreground/40" />
        <span aria-hidden className="pointer-events-none absolute bottom-3 left-3 size-3 border-b border-l border-foreground/40" />
        <span aria-hidden className="pointer-events-none absolute bottom-3 right-3 size-3 border-b border-r border-foreground/40" />

        {/* Mono annotations */}
        <span aria-hidden className="label-mono pointer-events-none absolute left-8 top-[0.95rem] text-[0.62rem] text-foreground/70">
          Fig. {num}
        </span>
        <span aria-hidden className="label-mono pointer-events-none absolute right-8 top-[0.95rem] text-[0.62rem] text-foreground/70">
          {project.year}
        </span>
        <span aria-hidden className="label-mono pointer-events-none absolute bottom-[0.95rem] left-8 hidden text-[0.62rem] text-foreground/70 sm:block">
          /projects/{project.slug}
        </span>
      </motion.div>
      <figcaption className="mt-3 flex gap-3 font-mono text-[0.7rem] leading-relaxed text-muted-foreground">
        <span aria-hidden className="text-foreground/60">
          {num}
        </span>
        <span>{project.visualCaption}</span>
      </figcaption>
    </figure>
  );
}

/** Large outlined numeral used as a quiet typographic backdrop. */
function GhostNumeral({ num, className }: { num: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "display pointer-events-none select-none text-[clamp(9rem,22vw,19rem)] leading-none text-transparent",
        className,
      )}
      style={{ WebkitTextStroke: "1px color-mix(in oklab, var(--foreground) 16%, transparent)" }}
    >
      {num}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Featured row: one of four distinct editorial layouts                       */
/* -------------------------------------------------------------------------- */

type Layout = "spread" | "left" | "right" | "plate";
const LAYOUTS: Layout[] = ["spread", "left", "right", "plate"];

function FeaturedRow({ project, index }: { project: Project; index: number }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  // Visual drifts inside its frame; the text column drifts gently the other way.
  const visualDrift = useTransform(scrollYProgress, [0, 1], ["-5%", "5%"]);
  const textDrift = useTransform(scrollYProgress, [0, 1], [36, -36]);

  const num = pad(index + 1);
  const headingId = `featured-${project.slug}-title`;
  const layout = LAYOUTS[index % LAYOUTS.length];
  const drift = reduce ? null : visualDrift;
  const textStyle = reduce ? undefined : { y: textDrift };

  const body = (
    <RevealGroup className="space-y-8" stagger={0.09}>
      <RevealItem>
        <p className="max-w-xl text-base leading-relaxed text-ink-soft md:text-[1.05rem]">{project.summary}</p>
      </RevealItem>
      {project.recognition ? (
        <RevealItem>
          <Recognition text={project.recognition} />
        </RevealItem>
      ) : null}
      <RevealItem>
        <SpecSheet project={project} />
      </RevealItem>
      <RevealItem>
        <Actions project={project} />
      </RevealItem>
    </RevealGroup>
  );

  if (layout === "spread") {
    // 01 — Full-width cinematic plate, headline split above, spec sheet beside the summary.
    return (
      <article ref={ref} aria-labelledby={headingId} className="relative">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-x-10">
          <Reveal className="lg:col-span-8">
            <Kicker project={project} num={num} />
            <Title project={project} id={headingId} className="mt-5" />
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-4 lg:pb-3">
            <p className="display text-2xl italic leading-tight text-ink-soft md:text-3xl">{project.tagline}</p>
          </Reveal>
        </div>
        <VisualPanel
          project={project}
          num={num}
          drift={drift}
          aspect="aspect-[4/3] sm:aspect-[16/9] lg:aspect-[21/9]"
          className="mt-10 md:mt-14"
        />
        <div className="mt-10 grid gap-10 md:mt-14 lg:grid-cols-12 lg:gap-x-10">
          <div aria-hidden className="hidden lg:col-span-3 lg:block">
            <p className="display sticky top-28 text-[7rem] leading-none text-foreground/90">{num}</p>
          </div>
          <div className="lg:col-span-9 lg:col-start-4">{body}</div>
        </div>
      </article>
    );
  }

  if (layout === "plate") {
    // 04 — Title-led journal plate: huge headline, pull-quote tagline, portrait figure.
    return (
      <article ref={ref} aria-labelledby={headingId} className="relative">
        <div className="border-t border-hairline pt-8">
          <Reveal>
            <Kicker project={project} num={num} />
          </Reveal>
          <Reveal delay={0.05}>
            <Title
              project={project}
              id={headingId}
              className="mt-6 text-[clamp(3.25rem,11vw,9rem)] leading-[0.88]"
            />
          </Reveal>
        </div>
        <div className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-12 lg:gap-x-12">
          <VisualPanel
            project={project}
            num={num}
            drift={drift}
            aspect="aspect-[4/3] sm:aspect-[4/5]"
            className="lg:col-span-5 lg:col-start-8 lg:row-start-1"
          />
          <motion.div className="lg:col-span-6 lg:col-start-1 lg:row-start-1" style={textStyle}>
            <Reveal>
              <p className="display mb-10 border-l border-signal/60 pl-5 text-3xl italic leading-[1.05] text-foreground md:text-4xl">
                {project.tagline}
              </p>
            </Reveal>
            {body}
          </motion.div>
        </div>
      </article>
    );
  }

  const visualLeft = layout === "left";

  // 02 / 03 — Asymmetric two-column rows, mirrored, with offset baselines.
  return (
    <article ref={ref} aria-labelledby={headingId} className="relative">
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-x-10">
        <div
          className={cn(
            "relative lg:row-start-1",
            visualLeft ? "lg:col-span-5 lg:col-start-8 lg:pt-10" : "lg:col-span-5 lg:col-start-1",
          )}
        >
          {!visualLeft ? (
            <GhostNumeral num={num} className="absolute -left-2 -top-24 hidden lg:block" />
          ) : null}
          <Reveal className="relative">
            <Kicker project={project} num={num} />
            <Title project={project} id={headingId} className="mt-5" />
            <p className="mt-5 max-w-md text-lg leading-snug text-foreground/85 md:text-xl">{project.tagline}</p>
          </Reveal>
        </div>

        <VisualPanel
          project={project}
          num={num}
          drift={drift}
          aspect="aspect-[4/3]"
          className={cn(
            "lg:row-span-2 lg:row-start-1",
            visualLeft ? "lg:col-span-7 lg:col-start-1" : "lg:col-span-7 lg:col-start-6 lg:mt-28",
          )}
        />

        <motion.div
          className={cn(
            "lg:row-start-2",
            visualLeft ? "lg:col-span-5 lg:col-start-8" : "lg:col-span-5 lg:col-start-1",
          )}
          style={textStyle}
        >
          {body}
        </motion.div>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/*  Section                                                                    */
/* -------------------------------------------------------------------------- */

export function FeaturedProjects() {
  const featured: Project[] = featuredProjects;
  const featuredSlugs = new Set(featured.map((p) => p.slug));
  const rest: Project[] = projects.filter((p: Project) => !featuredSlugs.has(p.slug));

  return (
    <Section
      id="projects"
      index="03"
      eyebrow="Selected work"
      title="Systems that have to decide."
      intro={
        <>
          {featured.length} featured builds, each with its features labelled as implemented, simulated,
          prototype or planned, and team work credited as team work.
        </>
      }
    >
      <ol className="space-y-32 md:space-y-48" aria-label="Featured projects">
        {featured.map((project, i) => (
          <li key={project.slug}>
            <FeaturedRow project={project} index={i} />
          </li>
        ))}
      </ol>

      {rest.length > 0 ? (
        <section aria-labelledby="more-work-title" className="mt-32 md:mt-48">
          <div className="flex flex-col gap-6 border-t border-hairline pt-10 md:flex-row md:items-end md:justify-between">
            <Reveal>
              <p className="label-mono flex items-center gap-3">
                <span className="text-signal">{pad(featured.length + 1)}</span>
                <span aria-hidden className="h-px w-6 bg-hairline" />
                <span>{pad(rest.length)} more projects</span>
              </p>
              <h3 id="more-work-title" className="display mt-4 text-[clamp(2.25rem,5vw,3.75rem)] text-foreground">
                More <em className="italic text-ink-soft">work</em>
              </h3>
            </Reveal>
            <Reveal delay={0.1}>
              <Link
                href="/projects"
                className="group/all inline-flex h-11 items-center gap-2 rounded-full border border-hairline px-5 text-sm font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-surface"
              >
                All projects &amp; filters
                <ArrowUpRight
                  aria-hidden
                  className="size-4 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/all:-translate-y-0.5 group-hover/all:translate-x-0.5"
                />
              </Link>
            </Reveal>
          </div>

          <RevealGroup as="ul" className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" stagger={0.07}>
            {rest.map((project, i) => (
              <RevealItem as="li" key={project.slug} className="h-full">
                <ProjectCard project={project} index={featured.length + i} variant="compact" />
              </RevealItem>
            ))}
          </RevealGroup>
        </section>
      ) : null}
    </Section>
  );
}
