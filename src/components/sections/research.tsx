"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { animate, motion, useInView, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { ArrowRight, FileText } from "lucide-react";
import { Section } from "@/components/layout/section";
import { DURATION, EASE_OUT_EXPO, Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import { AskKaiButton } from "@/components/kai/ask-kai-button";
import { getProject, profile, type Project, type ResearchDetail } from "@/content";
import { cn } from "@/lib/utils";

const RESEARCH_SLUG = "di-ugmt";

/* -------------------------------------------------------------------------- */
/*  Small helpers                                                              */
/* -------------------------------------------------------------------------- */

/** First `n` sentences of a paragraph (keeps the content's own wording). */
function firstSentences(text: string, n: number): string {
  const parts = text.split(/(?<=[.!?])\s+(?=[A-Z0-9“"(])/);
  return parts.slice(0, n).join(" ");
}

/**
 * The two equations that best explain the idea at a glance: the gate and the
 * objective it weights. Falls back to the first two in the data.
 */
function pickKeyEquations(equations: ResearchDetail["equations"]): ResearchDetail["equations"] {
  const preferred = [/gate/i, /objective/i]
    .map((re) => equations.find((e) => re.test(e.label)))
    .filter((e): e is ResearchDetail["equations"][number] => Boolean(e));
  return preferred.length === 2 ? preferred : equations.slice(0, 2);
}

const normalise = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");

/** Kausik's names as they may appear in an author list. */
const OWNER_NAMES = new Set([profile.name, profile.legalName].filter(Boolean).map((n) => normalise(n as string)));

/* -------------------------------------------------------------------------- */
/*  Schematic geometry                                                         */
/* -------------------------------------------------------------------------- */

type Pt = readonly [number, number];

interface Box {
  id: "view1" | "view2" | "student" | "teacher";
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  sub: string;
}

interface Geometry {
  width: number;
  height: number;
  /** Input fingerprint cells: origin, cell size, direction. */
  input: { x: number; y: number; cell: number; gap: number; dir: "col" | "row"; label: Pt; anchor: "start" | "middle" };
  boxes: Box[];
  ema: { path: Pt[]; label: Pt; anchor: "start" | "middle" };
  gate: Pt;
  gateLabel: Pt;
  gateAnchor: "start" | "middle" | "end";
  loss: Pt;
  lossR: number;
  /** Flow edges (input → views → networks). */
  flows: Pt[][];
  /** Student prediction → loss. */
  pred: Pt[];
  /** Teacher pseudo-target → gate (first part) and gate → loss (second part). */
  targetA: Pt[];
  targetB: Pt[];
  predLabel: { at: Pt; anchor: "start" | "middle" | "end" };
  targetLabel: { at: Pt; anchor: "start" | "middle" | "end" };
}

const BOX_COPY: Record<Box["id"], { title: string; sub: string }> = {
  view1: { title: "View 1", sub: "student view" },
  view2: { title: "View 2", sub: "teacher view" },
  student: { title: "Student", sub: "learns · θ" },
  teacher: { title: "Teacher", sub: "EMA · θ′" },
};

/** Labels pulled from the project's architecture / equations data, with neutral fallbacks. */
interface SchematicCopy {
  view1: string;
  view2: string;
  gate: string;
  gateSub?: string;
  ema?: string;
}

function schematicCopy(project: Project): SchematicCopy {
  const { nodes, edges } = project.architecture;
  const node = (id: string) => nodes.find((n) => n.id === id);
  const toTeacher = edges.find((e) => e.to === "teacher" && e.kind !== "control");
  const gate = node("gate");
  const ema = project.research?.equations.find((e) => /\bEMA\b/.test(e.label));
  const fits = (s: string | undefined, max: number) => (s && s.length <= max ? s : undefined);
  return {
    view1: fits(node("trf")?.label, 16) ?? BOX_COPY.view1.title,
    view2: fits(toTeacher?.label, 16) ?? BOX_COPY.view2.title,
    gate: (fits(gate?.label, 20) ?? "uncertainty gate").replace(/\s+g$/, "").toLowerCase(),
    gateSub: fits(gate?.sub, 26),
    ema: fits(ema?.expression.split(",")[0].trim(), 34),
  };
}

const box = (id: Box["id"], x: number, y: number, w: number, h: number): Box => ({ id, x, y, w, h, ...BOX_COPY[id] });

/** Landscape layout (tablet and up). */
const WIDE: Geometry = {
  width: 720,
  height: 400,
  input: { x: 40, y: 150, cell: 12, gap: 1, dir: "col", label: [46, 136], anchor: "middle" },
  boxes: [
    box("view1", 124, 78, 120, 44),
    box("view2", 124, 278, 120, 44),
    box("student", 300, 56, 156, 88),
    box("teacher", 300, 256, 156, 88),
  ],
  ema: { path: [[378, 144], [378, 256]], label: [390, 204], anchor: "start" },
  gate: [548, 300],
  gateLabel: [548, 336],
  gateAnchor: "middle",
  loss: [650, 200],
  lossR: 30,
  flows: [
    [[60, 200], [92, 200], [92, 100], [124, 100]],
    [[60, 200], [92, 200], [92, 300], [124, 300]],
    [[244, 100], [300, 100]],
    [[244, 300], [300, 300]],
  ],
  pred: [[456, 100], [650, 100], [650, 170]],
  targetA: [[456, 300], [548, 300]],
  targetB: [[548, 300], [650, 300], [650, 230]],
  predLabel: { at: [470, 90], anchor: "start" },
  targetLabel: { at: [470, 290], anchor: "start" },
};

/** Portrait layout (phones). */
const TALL: Geometry = {
  width: 360,
  height: 556,
  input: { x: 128, y: 34, cell: 12, gap: 1, dir: "row", label: [180, 24], anchor: "middle" },
  boxes: [
    box("view1", 34, 104, 122, 44),
    box("view2", 204, 104, 122, 44),
    box("student", 22, 206, 136, 84),
    box("teacher", 202, 206, 136, 84),
  ],
  ema: { path: [[158, 248], [202, 248]], label: [180, 236], anchor: "middle" },
  gate: [270, 392],
  gateLabel: [248, 396],
  gateAnchor: "end",
  loss: [180, 510],
  lossR: 30,
  flows: [
    [[180, 47], [180, 76], [95, 76], [95, 104]],
    [[180, 47], [180, 76], [265, 76], [265, 104]],
    [[95, 148], [95, 206]],
    [[265, 148], [265, 206]],
  ],
  pred: [[90, 290], [90, 510], [150, 510]],
  targetA: [[270, 290], [270, 392]],
  targetB: [[270, 392], [270, 510], [210, 510]],
  predLabel: { at: [98, 330], anchor: "start" },
  targetLabel: { at: [262, 330], anchor: "end" },
};

/* Polyline maths, so particles can travel along edges without DOM measurement. */

function segLengths(points: readonly Pt[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < points.length; i++) {
    out.push(Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  return out;
}

function polyLength(points: readonly Pt[]): number {
  return segLengths(points).reduce((a, b) => a + b, 0);
}

function pointAt(points: readonly Pt[], t: number): Pt {
  const lens = segLengths(points);
  const total = lens.reduce((a, b) => a + b, 0);
  let d = Math.min(Math.max(t, 0), 1) * total;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const k = lens[i] === 0 ? 0 : Math.min(d / lens[i], 1);
      const [x0, y0] = points[i];
      const [x1, y1] = points[i + 1];
      return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
    }
    d -= lens[i];
  }
  return points[points.length - 1];
}

const toPath = (points: readonly Pt[]) => points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");

/** Small chevron arrowhead at the end of a polyline. */
function arrowHead(points: readonly Pt[], size = 6): string {
  const [x1, y1] = points[points.length - 1];
  const [x0, y0] = points[points.length - 2];
  const a = Math.atan2(y1 - y0, x1 - x0);
  const l: Pt = [x1 - size * Math.cos(a - 0.5), y1 - size * Math.sin(a - 0.5)];
  const r: Pt = [x1 - size * Math.cos(a + 0.5), y1 - size * Math.sin(a + 0.5)];
  return `M${l[0]} ${l[1]} L${x1} ${y1} L${r[0]} ${r[1]}`;
}

/** Deterministic, decorative "signal strength" pattern for the input glyph. */
const INPUT_CELLS = [0.85, 0.15, 0.55, 0, 0.7, 0.3, 0, 0.95];

/* -------------------------------------------------------------------------- */
/*  Animated pieces                                                            */
/* -------------------------------------------------------------------------- */

function Edge({
  points,
  className,
  dashed,
  delay,
  animated,
}: {
  points: readonly Pt[];
  className: string;
  dashed?: boolean;
  delay: number;
  animated: boolean;
}) {
  const d = toPath(points);
  const head = arrowHead(points);
  if (!animated) {
    return (
      <g className={className}>
        <path d={d} fill="none" strokeWidth={1.25} strokeDasharray={dashed ? "4 4" : undefined} />
        <path d={head} fill="none" strokeWidth={1.25} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    );
  }
  return (
    <g className={className}>
      <motion.path
        d={d}
        fill="none"
        strokeWidth={1.25}
        strokeDasharray={dashed ? "4 4" : undefined}
        initial={{ pathLength: 0, opacity: 0 }}
        whileInView={{ pathLength: 1, opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: DURATION.slow, ease: EASE_OUT_EXPO, delay }}
      />
      <motion.path
        d={head}
        fill="none"
        strokeWidth={1.25}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: DURATION.fast, delay: delay + DURATION.slow * 0.8 }}
      />
    </g>
  );
}

/**
 * A pulse travelling along a polyline, driven by a shared clock (0 → 1).
 * `stopAt` makes it halt and fade at that fraction: a pseudo-target the gate rejects.
 * Only `transform` and `opacity` change per frame.
 */
function Particle({
  clock,
  points,
  offset,
  stopAt,
  className,
}: {
  clock: MotionValue<number>;
  points: readonly Pt[];
  offset: number;
  stopAt?: number;
  className: string;
}) {
  const phase = useTransform(clock, (c) => (c + offset) % 1);
  const x = useTransform(phase, (p) => pointAt(points, stopAt === undefined ? p : Math.min(p, stopAt))[0]);
  const y = useTransform(phase, (p) => pointAt(points, stopAt === undefined ? p : Math.min(p, stopAt))[1]);
  const opacity = useTransform(phase, (p) => {
    const fadeIn = Math.min(p / 0.08, 1);
    if (stopAt !== undefined) {
      return p <= stopAt ? fadeIn : Math.max(0, 1 - (p - stopAt) / 0.1);
    }
    return Math.min(fadeIn, Math.min((1 - p) / 0.08, 1));
  });
  return <motion.circle r={3.25} cx={0} cy={0} className={className} style={{ x, y, opacity }} />;
}

/** Tiny three-layer network glyph inside a model box. */
function NetworkGlyph({ b, dashed }: { b: Box; dashed?: boolean }) {
  const cols = [3, 4, 2];
  const left = b.x + b.w * 0.66;
  const span = b.w * 0.24;
  const top = b.y + 16;
  const height = b.h - 32;
  const nodes = cols.map((count, ci) =>
    Array.from({ length: count }, (_, ni): Pt => [
      left + (span * ci) / (cols.length - 1),
      top + (height * (ni + 1)) / (count + 1),
    ]),
  );
  return (
    <g aria-hidden>
      {nodes.slice(0, -1).map((col, ci) =>
        col.flatMap((a, ai) =>
          nodes[ci + 1].map((bPt, bi) => (
            <line
              key={`${ci}-${ai}-${bi}`}
              x1={a[0]}
              y1={a[1]}
              x2={bPt[0]}
              y2={bPt[1]}
              className="stroke-muted-foreground/35"
              strokeWidth={0.75}
              strokeDasharray={dashed ? "2 2" : undefined}
            />
          )),
        ),
      )}
      {nodes.flat().map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={2.4} className="fill-background stroke-foreground/70" strokeWidth={1} />
      ))}
    </g>
  );
}

function MethodSchematic({
  g,
  copy,
  label,
  className,
}: {
  g: Geometry;
  copy: SchematicCopy;
  label: string;
  className?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { margin: "0px 0px -10% 0px" });
  const animated = !reduce;
  const clock = useMotionValue(0);

  // One shared clock for every particle; it only runs while the figure is on screen.
  useEffect(() => {
    if (!animated || !inView) return;
    const controls = animate(clock, [clock.get(), clock.get() + 1], {
      duration: 4.2,
      ease: "linear",
      repeat: Infinity,
    });
    return () => controls.stop();
  }, [animated, inView, clock]);

  const target = [...g.targetA, ...g.targetB.slice(1)];
  const gateAt = polyLength(g.targetA) / polyLength(target);
  const fs = g.width < 500 ? 11 : 11.5;

  return (
    <svg
      ref={ref}
      role="img"
      aria-label={label}
      viewBox={`0 0 ${g.width} ${g.height}`}
      className={cn("h-auto w-full overflow-visible", className)}
    >
      {/* Input fingerprint */}
      <g aria-hidden>
        <text
          x={g.input.label[0]}
          y={g.input.label[1]}
          textAnchor={g.input.anchor}
          fontSize={fs}
          className="fill-muted-foreground font-mono"
        >
          input x
        </text>
        {INPUT_CELLS.map((v, i) => {
          const step = g.input.cell + g.input.gap;
          const x = g.input.dir === "col" ? g.input.x : g.input.x + i * step;
          const y = g.input.dir === "col" ? g.input.y + i * step : g.input.y;
          return (
            <g key={i}>
              <rect x={x} y={y} width={g.input.cell} height={g.input.cell} rx={2} className="fill-surface-2 stroke-hairline" />
              <rect
                x={x}
                y={y}
                width={g.input.cell}
                height={g.input.cell}
                rx={2}
                className="fill-signal"
                style={{ opacity: v * 0.85 }}
              />
            </g>
          );
        })}
      </g>

      {/* Edges */}
      <g aria-hidden>
        {g.flows.map((pts, i) => (
          <Edge key={i} points={pts} className="stroke-muted-foreground/70" delay={0.1 + i * 0.12} animated={animated} />
        ))}
        <Edge points={g.pred} className="stroke-foreground/70" delay={0.7} animated={animated} />
        <Edge points={target} className="stroke-signal" delay={0.8} animated={animated} />
        <Edge points={g.ema.path} className="stroke-signal-2" dashed delay={0.55} animated={animated} />
      </g>

      {/* Boxes */}
      <g aria-hidden>
        {g.boxes.map((b) => {
          const isModel = b.id === "student" || b.id === "teacher";
          return (
            <g key={b.id}>
              <rect
                x={b.x}
                y={b.y}
                width={b.w}
                height={b.h}
                rx={10}
                className={cn(isModel ? "fill-surface" : "fill-background", "stroke-foreground/25")}
                strokeDasharray={b.id === "teacher" ? "5 4" : undefined}
              />
              <text
                x={b.x + 12}
                y={b.y + (isModel ? 26 : 19)}
                fontSize={isModel ? fs + 2 : fs}
                className="fill-foreground font-sans"
              >
                {b.id === "view1" ? copy.view1 : b.id === "view2" ? copy.view2 : b.title}
              </text>
              <text
                x={b.x + 12}
                y={b.y + (isModel ? 44 : 34)}
                fontSize={fs - 2}
                className="fill-muted-foreground font-mono uppercase"
                letterSpacing="0.08em"
              >
                {b.sub}
              </text>
              {isModel ? <NetworkGlyph b={b} dashed={b.id === "teacher"} /> : null}
            </g>
          );
        })}
      </g>

      {/* EMA label */}
      <g aria-hidden>
        <text
          x={g.ema.label[0]}
          y={g.ema.label[1]}
          textAnchor={g.ema.anchor}
          fontSize={fs}
          className="fill-signal-2 font-mono"
        >
          EMA
        </text>
        {g.width >= 500 && copy.ema ? (
          <text x={g.ema.label[0]} y={g.ema.label[1] + 16} fontSize={fs - 1} className="fill-muted-foreground font-mono">
            {copy.ema}
          </text>
        ) : null}
      </g>

      {/* Edge labels */}
      <g aria-hidden className="font-mono">
        <text x={g.predLabel.at[0]} y={g.predLabel.at[1]} textAnchor={g.predLabel.anchor} fontSize={fs - 1} className="fill-muted-foreground">
          prediction
        </text>
        <text x={g.targetLabel.at[0]} y={g.targetLabel.at[1]} textAnchor={g.targetLabel.anchor} fontSize={fs - 1} className="fill-signal">
          pseudo-target
        </text>
      </g>

      {/* Particles (live only with motion allowed) */}
      {animated ? (
        <g aria-hidden>
          <Particle clock={clock} points={g.pred} offset={0} className="fill-foreground" />
          <Particle clock={clock} points={g.pred} offset={0.5} className="fill-foreground" />
          <Particle clock={clock} points={target} offset={0.05} className="fill-signal" />
          <Particle clock={clock} points={target} offset={0.3} stopAt={gateAt} className="fill-muted-foreground" />
          <Particle clock={clock} points={target} offset={0.55} className="fill-signal" />
          <Particle clock={clock} points={target} offset={0.8} stopAt={gateAt} className="fill-muted-foreground" />
        </g>
      ) : null}

      {/* Uncertainty gate */}
      <g aria-hidden>
        <rect
          x={g.gate[0] - 11}
          y={g.gate[1] - 11}
          width={22}
          height={22}
          rx={3}
          transform={`rotate(45 ${g.gate[0]} ${g.gate[1]})`}
          className="fill-background stroke-signal"
          strokeWidth={1.25}
        />
        <text x={g.gate[0]} y={g.gate[1] + 4} textAnchor="middle" fontSize={fs} className="fill-signal font-mono">
          g
        </text>
        <text
          x={g.gateLabel[0]}
          y={g.gateLabel[1]}
          textAnchor={g.gateAnchor}
          fontSize={fs - 1}
          className="fill-muted-foreground font-mono"
        >
          {copy.gate}
        </text>
        {g.width >= 500 && copy.gateSub ? (
          <text
            x={g.gateLabel[0]}
            y={g.gateLabel[1] + 15}
            textAnchor={g.gateAnchor}
            fontSize={fs - 2}
            className="fill-muted-foreground/80 font-mono"
          >
            {copy.gateSub}
          </text>
        ) : null}
      </g>

      {/* Consistency loss */}
      <g aria-hidden>
        <circle cx={g.loss[0]} cy={g.loss[1]} r={g.lossR} className="fill-surface stroke-foreground/40" />
        <text x={g.loss[0]} y={g.loss[1] - 1} textAnchor="middle" fontSize={fs + 4} className="fill-foreground font-display italic">
          ℓ
        </text>
        <text x={g.loss[0]} y={g.loss[1] + 13} textAnchor="middle" fontSize={fs - 2} className="fill-muted-foreground font-mono uppercase">
          cons
        </text>
      </g>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Section                                                                    */
/* -------------------------------------------------------------------------- */

function Authors({ authors }: { authors: ResearchDetail["authors"] }) {
  return (
    <div>
      <p className="label-mono">Authors</p>
      <ol className="mt-3 flex flex-wrap gap-x-1 gap-y-2 text-sm leading-relaxed">
        {authors.map((a, i) => {
          const isOwner = OWNER_NAMES.has(normalise(a.name));
          const last = i === authors.length - 1;
          return (
            <li key={a.name} className="inline-flex flex-wrap items-baseline gap-x-1.5">
              <span
                className={cn(
                  isOwner
                    ? "font-medium text-foreground underline decoration-signal decoration-1 underline-offset-[5px]"
                    : "text-muted-foreground",
                )}
              >
                {a.name}
              </span>
              {isOwner && (a.note || i === 0) ? (
                <span className="rounded-full border border-signal/40 px-2 py-0.5 font-mono text-[0.62rem] uppercase tracking-[0.14em] text-signal">
                  {a.note ?? "First author"}
                </span>
              ) : a.note ? (
                <span className="font-mono text-[0.7rem] text-muted-foreground">({a.note})</span>
              ) : null}
              {!last ? (
                <span aria-hidden className="text-muted-foreground">
                  ,
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function Research() {
  const project: Project | undefined = getProject(RESEARCH_SLUG);
  const research = project?.research;
  if (!project || !research) return null;

  const problem = firstSentences(project.problem, 2);
  const equations = pickKeyEquations(research.equations);
  const copy = schematicCopy(project);
  const schematicLabel =
    `Illustrative method schematic for ${project.title}. An unlabeled input reaches the two networks as two different views. ` +
    "The student network learns from one view; the teacher network, whose weights are an exponential moving average (EMA) of the student's, reads the other. " +
    `The ${copy.gate} filters the teacher's pseudo-targets, and a consistency loss compares the targets that pass with the student's predictions.`;

  return (
    <Section
      id="research"
      index="05"
      eyebrow="Research"
      title="Teaching a model to doubt its teacher."
      intro={project.tagline}
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-14 lg:grid-cols-12 lg:gap-x-12">
        {/* Manuscript card */}
        <div className="min-w-0 lg:col-span-5">
          <RevealGroup className="space-y-8" stagger={0.08}>
            <RevealItem>
              <p className="inline-flex max-w-full items-start gap-2.5 rounded-xl border border-dashed border-warning/50 bg-warning/[0.06] px-3.5 py-2.5 text-sm leading-snug text-foreground">
                <FileText className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                <span>
                  <span className="label-mono mb-1 block text-[0.62rem] text-warning">Publication status</span>
                  {research.publicationStatus}
                </span>
              </p>
            </RevealItem>
            <RevealItem>
              <h3 className="display text-[clamp(1.9rem,3.6vw,2.9rem)] leading-[1.02] text-foreground">
                {research.fullTitle}
              </h3>
            </RevealItem>
            <RevealItem>
              <Authors authors={research.authors} />
            </RevealItem>
            <RevealItem>
              <p className="label-mono">The problem</p>
              <p className="mt-3 max-w-lg text-base leading-relaxed text-ink-soft">{problem}</p>
            </RevealItem>
            <RevealItem>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={`/projects/${project.slug}`}
                  className="group/cta inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-foreground/85"
                >
                  Read the research case study
                  <ArrowRight
                    aria-hidden
                    className="size-4 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/cta:translate-x-1"
                  />
                </Link>
                <AskKaiButton projectSlug={project.slug} projectTitle={project.title} />
              </div>
            </RevealItem>
          </RevealGroup>
        </div>

        {/* Method schematic */}
        <Reveal className="min-w-0 lg:col-span-7" delay={0.1}>
          <figure>
            <div className="relative rounded-2xl border border-hairline bg-surface/60 p-4 sm:p-6 md:p-8">
              <div className="mb-4 flex items-center justify-between gap-4">
                <span className="label-mono">Fig. R1 · Method</span>
                <span aria-hidden className="label-mono hidden text-[0.62rem] sm:block">
                  semi-supervised · two views
                </span>
              </div>
              <MethodSchematic g={WIDE} copy={copy} label={schematicLabel} className="hidden sm:block" />
              <MethodSchematic
                g={TALL}
                copy={copy}
                label={schematicLabel}
                className="mx-auto max-w-[360px] sm:hidden"
              />
              <ul
                aria-hidden
                className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-hairline pt-4 font-mono text-[0.7rem] text-muted-foreground"
              >
                <li className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-signal" /> target passes the gate
                </li>
                <li className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-muted-foreground" /> uncertain target filtered
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-px w-4 border-t border-dashed border-signal-2" /> EMA weight update
                </li>
              </ul>
            </div>
            <figcaption className="mt-3 font-mono text-[0.7rem] leading-relaxed text-muted-foreground">
              Illustrative schematic of the method, not measured data.
            </figcaption>
          </figure>
        </Reveal>
      </div>

      {/* Method steps + equations */}
      <div className="mt-20 grid grid-cols-[minmax(0,1fr)] gap-14 border-t border-hairline pt-12 md:mt-28 lg:grid-cols-12 lg:gap-x-12">
        <div className="min-w-0 lg:col-span-5">
          <Reveal>
            <p className="label-mono">Method at a glance · {String(research.method.length).padStart(2, "0")} parts</p>
          </Reveal>
          <RevealGroup as="ol" className="mt-6 border-t border-hairline" stagger={0.05}>
            {research.method.map((m, i) => (
              <RevealItem
                as="li"
                key={m.name}
                className="grid grid-cols-[2.5rem_1fr] items-baseline gap-3 border-b border-hairline py-3.5"
              >
                <span className="font-mono text-xs text-signal">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-[0.95rem] text-foreground">{m.name}</span>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>

        {equations.length > 0 ? (
          <RevealGroup className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-5 lg:col-span-7" stagger={0.1}>
            {equations.map((eq, i) => (
              <RevealItem key={eq.label}>
                <figure className="overflow-hidden rounded-2xl border border-hairline bg-surface/60">
                  <figcaption className="flex items-center justify-between gap-4 border-b border-hairline px-5 py-3">
                    <span className="label-mono text-foreground">Eq. {i + 1}</span>
                    <span className="label-mono truncate text-right">{eq.label}</span>
                  </figcaption>
                  <div
                    className="overflow-x-auto px-5 py-7"
                    tabIndex={0}
                    role="region"
                    aria-label={`Equation ${i + 1}: ${eq.label}`}
                  >
                    <code className="block whitespace-pre font-mono text-[0.95rem] leading-relaxed text-foreground md:text-base">
                      {eq.expression}
                    </code>
                  </div>
                  <p className="border-t border-hairline px-5 py-4 text-sm leading-relaxed text-muted-foreground">
                    {eq.explanation}
                  </p>
                </figure>
              </RevealItem>
            ))}
          </RevealGroup>
        ) : null}
      </div>
    </Section>
  );
}
