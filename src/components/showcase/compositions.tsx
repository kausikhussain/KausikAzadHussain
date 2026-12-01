"use client";

import type { ComponentType } from "react";
import { ArrowRight } from "lucide-react";
import { ProjectVisual } from "@/components/projects/visuals";
import { ProjectStatusPill, StatusBadge } from "@/components/projects/status-badge";
import { projectMedia, type Project } from "@/content";
import { cn } from "@/lib/utils";
import {
  AccentLight,
  CoverLayer,
  Ctas,
  DeviceShot,
  FeatureStrip,
  GhostNumber,
  Kicker,
  MediaTag,
  Panel,
  RecognitionBadge,
  StackChips,
} from "./primitives";
import {
  archGroupLabel,
  archGroupNodes,
  archNode,
  archNodes,
  findEquation,
  findFeature,
  pad,
  stackItem,
  stackItems,
} from "./utils";

export interface CompositionProps {
  project: Project;
  /** Zero-based position among featured projects. */
  index: number;
  horizontal: boolean;
}

const ids = (project: Project) => ({
  panel: `showcase-${project.slug}`,
  heading: `showcase-${project.slug}-title`,
});

/** Plain-text maths: mono first, then fonts that carry ‖ ⊙ Σ and combining marks. */
const MATH_STACK =
  'var(--font-geist-mono), "JetBrains Mono", "SF Mono", Menlo, "Cascadia Mono", Consolas, "DejaVu Sans Mono", "Noto Sans Mono", "STIX Two Math", "Cambria Math", "Noto Sans Math", "Segoe UI Symbol", ui-monospace, monospace';

/** Visual-caption line under a figure. */
function Caption({ text, num, className }: { text: string; num: string; className?: string }) {
  return (
    <figcaption className={cn("flex gap-3 font-mono text-[0.64rem] leading-relaxed text-muted-foreground", className)}>
      <span aria-hidden className="shrink-0 text-foreground/60">
        Fig. {num}
      </span>
      <span className="lg:line-clamp-2">{text}</span>
    </figcaption>
  );
}

/** Four screw heads for brushed-metal frames. */
function Screws() {
  return (
    <>
      {["left-2.5 top-2.5", "right-2.5 top-2.5", "bottom-2.5 left-2.5", "bottom-2.5 right-2.5"].map((p) => (
        <span
          key={p}
          aria-hidden
          className={cn(
            "absolute size-1.5 rounded-full bg-foreground/20 shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]",
            p,
          )}
        />
      ))}
    </>
  );
}

/* ========================================================================== */
/*  01 · CrowdShield — control-room stage in a brushed-metal console           */
/* ========================================================================== */

const CROWD_CALLOUTS = [
  { id: "twin", heading: "Venue mapping" },
  { id: "risk", heading: "Risk zones" },
  { id: "router", heading: "Evacuation routes" },
];

export function CrowdShieldComposition({ project, index, horizontal }: CompositionProps) {
  const num = pad(index + 1);
  const { panel, heading } = ids(project);
  const cover = projectMedia[project.slug]?.cover;
  const callouts = CROWD_CALLOUTS.map((c) => ({ ...c, node: archNode(project, c.id) })).filter((c) => c.node);
  const ops = archNodes(project, ["risk", "forecast", "router", "server", "iccc"]);
  const screen = archNode(project, "iccc");

  return (
    <Panel
      id={panel}
      labelledBy={heading}
      label={`${num} ${project.title}`}
      horizontal={horizontal}
      backdrop={
        <>
          <AccentLight accent={project.accent} x="68%" y="58%" strength={16} />
          {cover ? <CoverLayer asset={cover} depth={0.25} /> : null}
          <div
            className="hairline-grid absolute inset-0 opacity-50"
            style={{ maskImage: "radial-gradient(60% 65% at 68% 58%, black, transparent 75%)" }}
          />
          <GhostNumber num={num} depth={0.45} className="-bottom-[0.14em] -left-[0.04em] text-[clamp(10rem,30vw,32rem)]" />
        </>
      }
    >
      <div className="grid h-full min-h-0 gap-8 lg:grid-cols-12 lg:grid-rows-[auto_minmax(0,1fr)] lg:gap-x-10 lg:gap-y-6">
        <header className="min-w-0 lg:col-span-8">
          <Kicker project={project} num={num} />
          <h3
            id={heading}
            className="display-grotesk mt-4 text-[clamp(2rem,9.4vw,4.5rem)] text-foreground lg:text-[clamp(3.25rem,min(5.6vw,10vh),6.5rem)]"
          >
            {project.title}
          </h3>
        </header>
        {project.recognition ? (
          <div className="lg:col-span-4 lg:self-end lg:justify-self-end">
            <RecognitionBadge text={project.recognition} />
          </div>
        ) : null}

        <div className="flex min-w-0 flex-col gap-5 lg:col-span-4 lg:row-start-2 lg:justify-end">
          <p className="display text-[1.65rem] leading-[1.05] text-foreground lg:text-[clamp(1.45rem,1.9vw,2rem)]">
            {project.tagline}
          </p>
          <p className="text-[0.9rem] leading-relaxed text-ink-soft lg:line-clamp-4">{project.summary}</p>
          <ProjectStatusPill project={project} className="self-start" />
          <FeatureStrip project={project} />
          <StackChips items={stackItems(project, 5)} />
          <Ctas project={project} />
        </div>

        <figure className="relative flex min-h-0 min-w-0 flex-col lg:col-span-8 lg:row-start-2">
          <div
            data-depth="0.08"
            className={cn("mat-brushed mat-edge-glow relative flex flex-col rounded-[1.75rem] p-2.5 md:p-3.5", horizontal && "min-h-0 flex-1")}
          >
            <Screws />
            <div className="mb-2.5 flex items-center justify-between gap-3 px-3">
              <span className="label-mono truncate text-[0.6rem] text-foreground/80">
                {screen?.label ?? project.title} · {screen?.sub}
              </span>
              <span aria-hidden className="flex shrink-0 items-center gap-1.5">
                <span className="size-1.5 animate-pulse-soft rounded-full" style={{ background: project.accent }} />
                <span className="size-1.5 rounded-full bg-success/70" />
                <span className="size-1.5 rounded-full bg-foreground/25" />
              </span>
            </div>
            <div
              className={cn(
                "relative overflow-hidden rounded-[1.1rem] border border-hairline bg-background",
                horizontal ? "min-h-0 flex-1" : "aspect-[4/3] sm:aspect-[16/10]",
              )}
            >
              <ProjectVisual visual={project.visual} accent={project.accent} className="h-full w-full" />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-60"
                style={{ background: "repeating-linear-gradient(0deg, rgb(255 255 255 / 0.03) 0 1px, transparent 1px 3px)" }}
              />
              <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[1.1rem] shadow-[inset_0_0_80px_rgb(0_0_0/0.45)]" />
            </div>
            <ul className="mt-3 grid gap-2 sm:grid-cols-3">
              {callouts.map((c) => (
                <li key={c.id} className="rounded-xl border border-hairline bg-background/55 px-3.5 py-2.5">
                  <span className="label-mono block text-[0.58rem]" style={{ color: project.accent }}>
                    {c.heading}
                  </span>
                  <span className="mt-1 block text-[0.82rem] font-medium text-foreground">{c.node?.label}</span>
                  <span className="block font-mono text-[0.66rem] text-muted-foreground">{c.node?.sub}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4 min-w-0">
            <p className="label-mono text-[0.6rem]">Operational systems</p>
            <ol aria-label="Operational systems" className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-2">
              {ops.map((node, i) => (
                <li key={node.id} className="flex items-center gap-1.5">
                  <span className="rounded-full border border-hairline bg-surface/70 px-3 py-1.5 font-mono text-[0.66rem] text-foreground">
                    {node.label}
                  </span>
                  {i < ops.length - 1 ? <ArrowRight aria-hidden className="size-3 text-muted-foreground" /> : null}
                </li>
              ))}
            </ol>
          </div>
          <Caption text={project.visualCaption} num={num} className="mt-3" />
        </figure>
      </div>
    </Panel>
  );
}

/* ========================================================================== */
/*  02 · JanSehat — clinical glass plates, devices when captures exist         */
/* ========================================================================== */

export function JanSehatComposition({ project, index, horizontal }: CompositionProps) {
  const num = pad(index + 1);
  const { panel, heading } = ids(project);
  const media = projectMedia[project.slug];
  const desktop = media?.screenshots.find((s) => s.device !== "mobile");
  const mobile = media?.screenshots.find((s) => s.device === "mobile");
  const hasShots = Boolean(desktop);

  const steps = [
    { step: project.workflow[0], node: archNode(project, "i18n"), feature: findFeature(project, "English, Hindi") },
    { step: project.workflow[1], node: archNode(project, "symptom"), feature: findFeature(project, "AI symptom checker") },
    { step: project.workflow[3], node: archNode(project, "nav"), feature: findFeature(project, "Pharmacy and hospital finder") },
  ].filter((s) => s.step);
  const own = archGroupNodes(project, "own");
  const team = archNodes(project, ["spa", "symptom", "voice", "server"]);

  const flow = (
    <ProjectVisual visual={project.visual} accent={project.accent} className="h-full w-full" />
  );

  return (
    <Panel
      id={panel}
      labelledBy={heading}
      label={`${num} ${project.title}`}
      horizontal={horizontal}
      backdrop={
        <>
          <AccentLight accent={project.accent} x="30%" y="45%" strength={14} />
          {media?.cover ? <CoverLayer asset={media.cover} depth={0.25} /> : null}
          <GhostNumber num={num} depth={0.4} className="-right-[0.06em] -top-[0.1em] text-[clamp(10rem,28vw,30rem)]" />
        </>
      }
    >
      <div className="grid h-full min-h-0 gap-10 lg:grid-cols-12 lg:gap-x-12">
        {/* Visual stage */}
        <div className="flex min-h-0 min-w-0 flex-col gap-4 lg:col-span-7 lg:row-start-1">
          <div className={cn("relative", horizontal ? "min-h-0 flex-1" : "aspect-[4/3] sm:aspect-[16/10]")}>
            {/* Layered glass plates behind the main one (depth). */}
            <div
              aria-hidden
              data-depth="0.22"
              className="absolute inset-[6%_-2%_-3%_8%] rounded-[2rem] border border-success/15 bg-success/[0.03]"
            />
            <div
              aria-hidden
              data-depth="0.12"
              className="absolute inset-[3%_1%_0%_4%] rounded-[2rem] border border-hairline bg-surface/30"
            />
            {hasShots && desktop ? (
              <>
                <DeviceShot asset={desktop} device="laptop" sizes="(min-width: 1024px) 50vw, 92vw" depth={0.06} className="absolute left-[2%] top-[2%] w-[82%]" />
                {mobile ? (
                  <DeviceShot asset={mobile} device="phone" sizes="(min-width: 1024px) 14vw, 30vw" depth={0.18} className="absolute bottom-0 right-[2%] w-[22%]" />
                ) : null}
                <figure data-depth="0.1" className="mat-frost absolute bottom-[4%] left-0 h-[38%] w-[44%] overflow-hidden rounded-2xl">
                  {flow}
                </figure>
              </>
            ) : (
              <figure className="mat-frost absolute inset-0 overflow-hidden rounded-[2rem] shadow-[0_40px_100px_-50px_rgb(0_0_0/0.8)]">
                <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-success/50 to-transparent" />
                {flow}
              </figure>
            )}
          </div>

          <ol aria-label="Patient workflow" className="grid gap-2 sm:grid-cols-3">
            {steps.map(({ step, node, feature }, i) => (
              <li key={step.title} className="relative rounded-2xl border border-hairline bg-background/60 p-3.5">
                <span className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[0.62rem] tabular-nums text-muted-foreground">{pad(i + 1)}</span>
                  {feature ? <StatusBadge status={feature.status} /> : null}
                </span>
                <span className="mt-2 block text-[0.86rem] font-medium leading-snug text-foreground">{step.title}</span>
                {node?.sub ? <span className="mt-0.5 block font-mono text-[0.64rem] text-muted-foreground">{node.label} · {node.sub}</span> : null}
              </li>
            ))}
          </ol>
          <Caption text={project.visualCaption} num={num} />
        </div>

        {/* Editorial column */}
        <div className="flex min-w-0 flex-col justify-center gap-5 lg:col-span-5 lg:row-start-1">
          <Kicker project={project} num={num} />
          <h3 id={heading} className="display text-[clamp(3.4rem,15vw,6rem)] leading-[0.9] text-foreground lg:text-[clamp(4rem,min(7.4vw,13vh),8rem)]">
            {project.title}
          </h3>
          <p className="max-w-md text-lg leading-snug text-foreground/90">{project.tagline}</p>
          <p className="text-[0.9rem] leading-relaxed text-ink-soft lg:line-clamp-3">{project.summary}</p>

          <div className="grid gap-3 rounded-2xl border border-hairline bg-background/50 p-4 sm:grid-cols-2">
            <div className="min-w-0">
              <p className="label-mono flex items-center gap-2 text-[0.6rem]" style={{ color: project.accent }}>
                <span aria-hidden className="size-1.5 rotate-45" style={{ background: project.accent }} />
                {archGroupLabel(project, "own") ?? project.role.title}
              </p>
              <ul className="mt-2 space-y-1.5">
                {own.map((n) => (
                  <li key={n.id} className="text-[0.82rem] leading-snug text-foreground">
                    {n.label}
                    <span className="block font-mono text-[0.64rem] text-muted-foreground">{n.sub}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="min-w-0 sm:border-l sm:border-hairline sm:pl-4">
              <p className="label-mono text-[0.6rem]">Team-built</p>
              <ul className="mt-2 space-y-1 text-[0.8rem] leading-snug text-muted-foreground">
                {team.map((n) => (
                  <li key={n.id}>{n.label}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ProjectStatusPill project={project} />
          </div>
          {project.recognition ? <RecognitionBadge text={project.recognition} /> : null}
          <FeatureStrip project={project} />
          <Ctas project={project} />
        </div>
      </div>
    </Panel>
  );
}

/* ========================================================================== */
/*  03 · Victus — distributed-compute environment                              */
/* ========================================================================== */

/** Deterministic "lit" cells for the node-grid backdrop (decorative, no data). */
const LIT_CELLS = [
  [12, 18], [14, 18], [16, 22], [62, 14], [64, 14], [66, 16], [80, 70], [82, 72], [22, 78], [24, 80], [48, 86], [90, 30],
];

export function VictusComposition({ project, index, horizontal }: CompositionProps) {
  const num = pad(index + 1);
  const { panel, heading } = ids(project);
  const cover = projectMedia[project.slug]?.cover;
  const workers = archGroupNodes(project, "workers");
  const coord = archNode(project, "coord");
  const zk = archNodes(project, ["merkle", "circuit", "proofapi", "contract"]);
  const dash = archNode(project, "dash");
  const cpu = stackItem(project, /cpu/i);
  const lockstep = findFeature(project, "Synchronous gradient");
  const dashboard = findFeature(project, "Live training dashboard");
  const reward = findFeature(project, "ZK-gated reward");
  const keyStack = project.stack.map((g) => g.items[0]).filter(Boolean);

  return (
    <Panel
      id={panel}
      labelledBy={heading}
      label={`${num} ${project.title}`}
      horizontal={horizontal}
      backdrop={
        <>
          <div
            className="absolute inset-0 opacity-70"
            style={{
              backgroundImage: `radial-gradient(circle, color-mix(in oklab, ${project.accent} 30%, transparent) 1px, transparent 1.6px)`,
              backgroundSize: "22px 22px",
              maskImage: "radial-gradient(80% 75% at 50% 50%, black 30%, transparent 85%)",
            }}
          />
          <div data-depth="0.3" className="absolute inset-0">
            {LIT_CELLS.map(([x, y]) => (
              <span
                key={`${x}-${y}`}
                className="absolute size-[5px] rounded-[1px]"
                style={{ left: `${x}%`, top: `${y}%`, background: project.accent, opacity: 0.55, boxShadow: `0 0 12px ${project.accent}` }}
              />
            ))}
          </div>
          <AccentLight accent={project.accent} x="50%" y="55%" strength={14} />
          {cover ? <CoverLayer asset={cover} depth={0.2} /> : null}
        </>
      }
    >
      <div className="grid h-full min-h-0 gap-8 lg:grid-cols-12 lg:grid-rows-[auto_minmax(0,1fr)_auto] lg:gap-x-8 lg:gap-y-5">
        <header className="min-w-0 lg:col-span-7">
          <Kicker project={project} num={num} />
          <h3
            id={heading}
            className="display-grotesk text-metal mt-3 text-[clamp(3.6rem,19vw,7rem)] lg:text-[clamp(4.5rem,min(10vw,15vh),10rem)]"
          >
            {project.title}
          </h3>
        </header>
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-5 lg:self-end">
          <p className="display text-[1.55rem] leading-[1.08] text-foreground lg:text-[clamp(1.4rem,1.8vw,1.9rem)]">{project.tagline}</p>
          <div className="mat-frost flex items-start gap-3 rounded-2xl p-3.5">
            <span aria-hidden className="mt-1 size-2 shrink-0 rotate-45" style={{ background: project.accent }} />
            <div className="min-w-0 flex-1">
              <p className="label-mono text-[0.6rem]" style={{ color: project.accent }}>
                {archGroupLabel(project, "ui") ?? project.role.title}
              </p>
              <p className="mt-1 text-[0.86rem] font-medium text-foreground">{project.role.title}</p>
              {dash?.sub ? <p className="font-mono text-[0.64rem] text-muted-foreground">{dash.label} · {dash.sub}</p> : null}
            </div>
            {dashboard ? <StatusBadge status={dashboard.status} className="hidden sm:inline-flex" /> : null}
          </div>
        </div>

        {/* Worker rack */}
        <div className="min-w-0 lg:col-span-3 lg:row-start-2 lg:self-center">
          <p className="label-mono flex flex-wrap items-center gap-2 text-[0.6rem]">
            {archGroupLabel(project, "workers")}
            {cpu ? <span className="rounded-full border border-hairline px-2 py-0.5 text-foreground/80">{cpu}</span> : null}
          </p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-1">
            {workers.map((w, i) => (
              <li key={w.id} className="mat-brushed relative rounded-xl px-3.5 py-3">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[0.84rem] font-medium text-foreground">{w.label}</span>
                  <span aria-hidden className="size-1.5 animate-pulse-soft rounded-full" style={{ background: project.accent, animationDelay: `${i * 0.4}s` }} />
                </span>
                <span className="mt-0.5 block font-mono text-[0.64rem] text-muted-foreground">{w.sub}</span>
                <span aria-hidden className="mt-2.5 flex gap-[3px]">
                  {Array.from({ length: 14 }, (_, k) => (
                    <span key={k} className="h-1 flex-1 rounded-[1px] bg-foreground/10" style={(k + i * 3) % 5 < 2 ? { background: `color-mix(in oklab, ${project.accent} 55%, transparent)` } : undefined} />
                  ))}
                </span>
              </li>
            ))}
          </ul>
          {lockstep ? (
            <p className="mt-3 flex flex-wrap items-center gap-2 text-[0.78rem] text-ink-soft">
              <StatusBadge status={lockstep.status} />
              {lockstep.title}
            </p>
          ) : null}
        </div>

        {/* Coordinator window */}
        <figure className="flex min-h-0 min-w-0 flex-col lg:col-span-6 lg:row-start-2">
          <div
            data-depth="0.06"
            className={cn(
              "relative overflow-hidden rounded-2xl border border-hairline bg-background/75 shadow-[0_40px_100px_-50px_rgb(0_0_0/0.9)]",
              horizontal ? "min-h-0 flex-1" : "aspect-[4/3] sm:aspect-[16/10]",
            )}
          >
            <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3 border-b border-hairline bg-background/70 px-4 py-2 backdrop-blur-sm">
              <span className="label-mono truncate text-[0.58rem] text-foreground/80">
                {coord?.label} · {coord?.sub}
              </span>
              <span aria-hidden className="flex gap-1">
                {[0, 1, 2].map((k) => (
                  <span key={k} className="h-2.5 w-1 rounded-[1px]" style={{ background: project.accent, opacity: 0.35 + k * 0.25 }} />
                ))}
              </span>
            </div>
            <ProjectVisual visual={project.visual} accent={project.accent} className="h-full w-full pt-8" />
          </div>
          <Caption text={project.visualCaption} num={num} className="mt-2.5" />
        </figure>

        {/* ZK reward lane */}
        <div className="min-w-0 lg:col-span-3 lg:row-start-2 lg:self-center">
          <p className="label-mono text-[0.6rem]">ZK reward lane</p>
          <ol aria-label="ZK reward lane" className="relative mt-3 space-y-2 pl-5">
            <span aria-hidden className="absolute bottom-3 left-[0.3rem] top-3 w-px" style={{ background: `linear-gradient(${project.accent}, transparent)` }} />
            {zk.map((n) => (
              <li key={n.id} className="relative rounded-xl border border-hairline bg-background/55 px-3.5 py-2.5">
                <span aria-hidden className="absolute -left-[1.06rem] top-1/2 size-2 -translate-y-1/2 rotate-45 border bg-background" style={{ borderColor: project.accent }} />
                <span className="block text-[0.82rem] font-medium text-foreground">{n.label}</span>
                <span className="block font-mono text-[0.62rem] text-muted-foreground">{n.sub}</span>
              </li>
            ))}
          </ol>
          {reward ? (
            <p className="mt-3 flex flex-wrap items-center gap-2 text-[0.78rem] text-ink-soft">
              <StatusBadge status={reward.status} />
              {reward.title}
            </p>
          ) : null}
        </div>

        {/* Bottom bar */}
        <div className="grid min-w-0 gap-5 border-t border-hairline pt-5 lg:col-span-12 lg:grid-cols-12 lg:items-end lg:gap-8">
          <p className="text-[0.9rem] leading-relaxed text-ink-soft lg:col-span-5 lg:line-clamp-3">{project.summary}</p>
          <div className="flex min-w-0 flex-col gap-3 lg:col-span-3">
            <ProjectStatusPill project={project} className="self-start" />
            <FeatureStrip project={project} />
          </div>
          <div className="flex min-w-0 flex-col gap-3 lg:col-span-4 lg:items-end">
            <StackChips items={keyStack} className="lg:[&_ul]:justify-end" />
            <Ctas project={project} className="lg:justify-end" />
          </div>
        </div>
      </div>
    </Panel>
  );
}

/* ========================================================================== */
/*  04 · DI-UGMT — scientific plate in violet light                            */
/* ========================================================================== */

export function ResearchComposition({ project, index, horizontal }: CompositionProps) {
  const num = pad(index + 1);
  const { panel, heading } = ids(project);
  const cover = projectMedia[project.slug]?.cover;
  const research = project.research;
  const eq = findEquation(research, "Reliability gate");

  return (
    <Panel
      id={panel}
      labelledBy={heading}
      label={`${num} ${project.title}`}
      horizontal={horizontal}
      backdrop={
        <>
          <AccentLight accent="var(--violet)" x="30%" y="40%" strength={22} />
          {cover ? <CoverLayer asset={cover} depth={0.2} /> : null}
          {/* Topographic contour field (from Direction B), purely decorative. */}
          <svg data-depth="0.3" className="absolute inset-0 h-full w-full opacity-[0.22]" viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice" fill="none">
            {Array.from({ length: 9 }, (_, i) => (
              <ellipse key={i} cx="78" cy="30" rx={6 + i * 6} ry={4 + i * 3.6} stroke="var(--violet)" strokeWidth="0.12" />
            ))}
          </svg>
        </>
      }
    >
      <div className="relative flex h-full min-h-0 flex-col rounded-[2rem] border border-violet/25 bg-background/70 p-5 shadow-[0_0_0_1px_rgb(0_0_0/0.2),0_60px_120px_-60px_color-mix(in_oklab,var(--violet)_45%,transparent)] md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-violet/20 pb-4">
          <p className="label-mono flex items-center gap-3 text-[0.62rem]">
            <span className="text-violet">Plate {num}</span>
            <span aria-hidden className="h-px w-6 bg-violet/40" />
            <span>Research</span>
          </p>
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <ProjectStatusPill project={project} className="px-3.5 py-1 text-[0.78rem]" />
            {research ? (
              <span className="hidden max-w-[30rem] font-mono text-[0.62rem] leading-snug text-muted-foreground xl:block">
                {research.publicationStatus}
              </span>
            ) : null}
          </div>
        </div>

        <div className="mt-5 grid min-h-0 flex-1 gap-8 lg:grid-cols-12 lg:gap-10">
          <figure className="flex min-h-0 min-w-0 flex-col lg:col-span-6">
            <div
              className={cn(
                "relative overflow-hidden rounded-xl border border-hairline bg-surface/50",
                horizontal ? "min-h-0 flex-1" : "aspect-[4/3]",
              )}
            >
              <ProjectVisual visual={project.visual} accent={project.accent} className="h-full w-full" />
              {["left-3 top-3 border-l border-t", "right-3 top-3 border-r border-t", "bottom-3 left-3 border-b border-l", "bottom-3 right-3 border-b border-r"].map((c) => (
                <span key={c} aria-hidden className={cn("pointer-events-none absolute size-3 border-violet/60", c)} />
              ))}
            </div>
            <Caption text={project.visualCaption} num={num} className="mt-3" />
          </figure>

          <div className="flex min-w-0 flex-col justify-center gap-4 lg:col-span-6">
            <Kicker project={project} num={num} />
            <h3 id={heading} className="display text-[clamp(3.2rem,15vw,5.5rem)] leading-[0.9] text-foreground lg:text-[clamp(3.6rem,min(6.4vw,11vh),7rem)]">
              {project.title}
            </h3>
            {research ? (
              <p className="display text-[1.3rem] italic leading-[1.15] text-ink-soft lg:line-clamp-3 lg:text-[clamp(1.1rem,1.4vw,1.45rem)]">
                {research.fullTitle}
              </p>
            ) : null}
            {research ? (
              <ul aria-label="Authors" className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[0.66rem] text-muted-foreground">
                {research.authors.map((a, i) => (
                  <li key={a.name} className={i === 0 ? "text-foreground" : undefined}>
                    {a.name}
                    {a.note ? <span className="text-violet"> · {a.note}</span> : null}
                  </li>
                ))}
              </ul>
            ) : null}
            {eq ? (
              <figure className="rounded-xl border border-violet/30 bg-violet/[0.05]">
                <figcaption className="flex items-center justify-between gap-3 border-b border-violet/20 px-4 py-2">
                  <span className="label-mono text-[0.6rem] text-violet">Eq. · {eq.label}</span>
                  <span className="label-mono hidden text-[0.56rem] sm:inline">Plain-text notation</span>
                </figcaption>
                <pre
                  className="overflow-x-auto px-4 py-3 text-[0.95rem] leading-relaxed text-foreground [font-variant-ligatures:none] md:text-[1.05rem]"
                  style={{ fontFamily: MATH_STACK, whiteSpace: "pre" }}
                >
                  {eq.expression}
                </pre>
                <p className="px-4 pb-3 text-[0.75rem] leading-snug text-muted-foreground">{eq.explanation}</p>
              </figure>
            ) : null}
            <p className="text-[0.88rem] leading-relaxed text-ink-soft lg:line-clamp-2">{project.summary}</p>
            <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
              <FeatureStrip project={project} />
              <StackChips items={stackItems(project, 3)} />
            </div>
            <Ctas project={project} />
          </div>
        </div>
      </div>
    </Panel>
  );
}

/* ========================================================================== */
/*  05 · DevDocs AI — documentation-intelligence interface                     */
/* ========================================================================== */

export function DevDocsComposition({ project, index, horizontal }: CompositionProps) {
  const num = pad(index + 1);
  const { panel, heading } = ids(project);
  const cover = projectMedia[project.slug]?.cover;
  const strata = archNodes(project, ["parse", "chunk", "embed", "chroma"]);
  const retriever = archNode(project, "retr");
  const providers = archNode(project, "llm");
  const validator = archNode(project, "cite");
  const citations = findFeature(project, "Citation validation");
  const providerSteps = providers?.sub?.split("→").map((s) => s.trim()).filter(Boolean) ?? [];

  return (
    <Panel
      id={panel}
      labelledBy={heading}
      label={`${num} ${project.title}`}
      horizontal={horizontal}
      backdrop={
        <>
          <AccentLight accent={project.accent} x="50%" y="20%" strength={15} />
          {cover ? <CoverLayer asset={cover} depth={0.2} /> : null}
          <GhostNumber num={num} depth={0.4} className="-bottom-[0.16em] right-[2%] text-[clamp(10rem,26vw,28rem)]" />
        </>
      }
    >
      <div className="flex h-full min-h-0 flex-col gap-6 lg:gap-7">
        {/* Product frame */}
        <div
          data-depth="0.05"
          className={cn(
            "mat-frost relative flex flex-col overflow-hidden rounded-[1.5rem] shadow-[0_50px_120px_-60px_rgb(0_0_0/0.9)]",
            horizontal && "min-h-0 flex-1",
          )}
        >
          <div className="flex items-center gap-3 border-b border-hairline px-4 py-2.5">
            <span aria-hidden className="flex gap-1.5">
              <span className="size-2.5 rounded-full bg-foreground/15" />
              <span className="size-2.5 rounded-full bg-foreground/15" />
              <span className="size-2.5 rounded-full bg-foreground/15" />
            </span>
            <span className="label-mono min-w-0 flex-1 truncate text-center text-[0.6rem]">
              {project.title} · interface mock-up
            </span>
            <MediaTag>Illustration</MediaTag>
          </div>

          <div className="grid min-h-0 flex-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)_minmax(0,1.1fr)]">
            {/* 01 Document strata */}
            <div className="min-w-0 border-b border-hairline p-4 md:border-b-0 md:border-r">
              <p className="label-mono text-[0.58rem]">01 · Document strata</p>
              <ol aria-label="Ingestion" className="mt-3 space-y-1.5">
                {strata.map((n, i) => (
                  <li
                    key={n.id}
                    className="rounded-lg border border-hairline bg-surface/80 px-3 py-2 shadow-[0_8px_20px_-14px_rgb(0_0_0/0.8)]"
                    style={{ marginLeft: `${i * 6}px`, borderLeftColor: `color-mix(in oklab, ${project.accent} ${30 + i * 15}%, transparent)`, borderLeftWidth: 2 }}
                  >
                    <span className="block text-[0.78rem] font-medium text-foreground">{n.label}</span>
                    <span className="block font-mono text-[0.6rem] leading-snug text-muted-foreground lg:truncate">{n.sub}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* 02 Retrieval */}
            <figure className={cn("relative min-w-0 border-b border-hairline md:border-b-0 md:border-r", !horizontal && "aspect-[16/10] md:aspect-auto md:min-h-[22rem]")}>
              <p className="label-mono absolute left-4 top-4 z-10 text-[0.58rem]">02 · Retrieval</p>
              {retriever?.sub ? (
                <MediaTag className="absolute right-4 top-3.5 z-10 hidden xl:inline-flex">{retriever.label} · {retriever.sub}</MediaTag>
              ) : null}
              <ProjectVisual visual={project.visual} accent={project.accent} className="h-full w-full" />
            </figure>

            {/* 03 Cited answer */}
            <div className="flex min-w-0 flex-col gap-3 p-4">
              <p className="label-mono text-[0.58rem]">03 · Cited answer</p>
              <div aria-hidden className="space-y-1.5 rounded-xl border border-hairline bg-background/60 p-3">
                {[92, 78, 86, 54].map((w, i) => (
                  <span key={i} className="flex items-center gap-1.5">
                    <span className="h-1.5 rounded-full bg-foreground/12" style={{ width: `${w - (i === 1 ? 20 : 0)}%` }} />
                    {i === 1 || i === 3 ? (
                      <span className="rounded border px-1 font-mono text-[0.5rem] leading-[1.4]" style={{ borderColor: project.accent, color: project.accent }}>
                        src
                      </span>
                    ) : null}
                  </span>
                ))}
              </div>
              {providerSteps.length > 0 ? (
                <div>
                  <p className="font-mono text-[0.6rem] text-muted-foreground">{providers?.label}</p>
                  <ol aria-label={providers?.label} className="mt-1.5 flex flex-wrap items-center gap-1">
                    {providerSteps.map((p, i) => (
                      <li key={p} className="flex items-center gap-1">
                        <span className="rounded-full border border-hairline bg-surface/70 px-2 py-0.5 font-mono text-[0.6rem] text-foreground">{p}</span>
                        {i < providerSteps.length - 1 ? <ArrowRight aria-hidden className="size-2.5 text-muted-foreground" /> : null}
                      </li>
                    ))}
                  </ol>
                </div>
              ) : null}
              {validator ? (
                <p className="text-[0.76rem] leading-snug text-foreground">
                  {validator.label}
                  <span className="block font-mono text-[0.6rem] text-muted-foreground">{validator.sub}</span>
                </p>
              ) : null}
              {citations ? <StatusBadge status={citations.status} className="mt-auto self-start" /> : null}
            </div>
          </div>
        </div>

        {/* Launch copy */}
        <div className="grid min-w-0 gap-6 lg:grid-cols-12 lg:items-end lg:gap-10">
          <div className="min-w-0 lg:col-span-6">
            <Kicker project={project} num={num} />
            <h3
              id={heading}
              className="display-grotesk mt-3 text-[clamp(2.2rem,11vw,4.5rem)] text-foreground lg:text-[clamp(3rem,min(5.4vw,9.5vh),6rem)]"
            >
              {project.title}
            </h3>
            <p className="mt-3 max-w-xl text-[1.05rem] leading-snug text-foreground/85">{project.tagline}</p>
          </div>
          <div className="flex min-w-0 flex-col gap-4 lg:col-span-6">
            <p className="text-[0.88rem] leading-relaxed text-ink-soft lg:line-clamp-3">{project.summary}</p>
            <div className="grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-end">
              <ProjectStatusPill project={project} className="self-start" />
              <FeatureStrip project={project} />
            </div>
            <StackChips items={stackItems(project, 6)} />
            <Ctas project={project} />
          </div>
        </div>
        <p className="sr-only">{project.visualCaption}</p>
      </div>
    </Panel>
  );
}

/* ========================================================================== */
/*  Fallback for any future featured project                                   */
/* ========================================================================== */

export function GenericComposition({ project, index, horizontal }: CompositionProps) {
  const num = pad(index + 1);
  const { panel, heading } = ids(project);
  return (
    <Panel
      id={panel}
      labelledBy={heading}
      label={`${num} ${project.title}`}
      horizontal={horizontal}
      backdrop={<AccentLight accent={project.accent} />}
    >
      <div className="grid h-full min-h-0 gap-10 lg:grid-cols-12 lg:items-center">
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-5">
          <Kicker project={project} num={num} />
          <h3 id={heading} className="display text-[clamp(3rem,12vw,7rem)] text-foreground">
            {project.title}
          </h3>
          <p className="text-lg text-foreground/90">{project.tagline}</p>
          <p className="text-[0.9rem] leading-relaxed text-ink-soft lg:line-clamp-3">{project.summary}</p>
          <ProjectStatusPill project={project} className="self-start" />
          <FeatureStrip project={project} />
          <StackChips items={stackItems(project, 5)} />
          <Ctas project={project} />
        </div>
        <figure className={cn("min-w-0 lg:col-span-7", horizontal ? "h-[70%]" : "aspect-[16/10]")}>
          <div className="h-full overflow-hidden rounded-2xl border border-hairline bg-surface/60">
            <ProjectVisual visual={project.visual} accent={project.accent} className="h-full w-full" />
          </div>
          <Caption text={project.visualCaption} num={num} className="mt-3" />
        </figure>
      </div>
    </Panel>
  );
}

export const SHOWCASE_COMPOSITIONS: Record<string, ComponentType<CompositionProps>> = {
  crowdshield: CrowdShieldComposition,
  jansehat: JanSehatComposition,
  victus: VictusComposition,
  "di-ugmt": ResearchComposition,
  "devdocs-ai": DevDocsComposition,
};
