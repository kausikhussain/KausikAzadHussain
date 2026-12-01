"use client";

import { useEffect, useRef } from "react";
import { animate, motion, useInView, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { DURATION, EASE_OUT_EXPO } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";
import { arrowHead, pointAt, polyLength, toPath, type Pt } from "./geometry";

/**
 * Fig. R2: the method as an animated schematic. Scan → P² → (student path:
 * structured RF perturbation → student) and (teacher path: clean scan → EMA
 * teacher, five MC-dropout passes) → reliability gate → gated consistency loss.
 * Labels come from the project's architecture data via `MethodCopy`.
 */

export interface MethodCopy {
  p2: string;
  perturb: string;
  perturbSub: string;
  student: string;
  studentSub: string;
  teacher: string;
  teacherSub: string;
  gate: string;
  gateSub?: string;
  ema?: string;
}

interface BoxGeo {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Geometry {
  width: number;
  height: number;
  font: number;
  input: { x: number; y: number; cell: number; dir: "col" | "row"; label: Pt; anchor: "start" | "middle" };
  p2: BoxGeo;
  perturb: BoxGeo;
  student: BoxGeo;
  teacher: BoxGeo;
  ema: { path: Pt[]; label: Pt; anchor: "start" | "middle" };
  gate: Pt;
  gateLabel: Pt;
  gateAnchor: "start" | "middle" | "end";
  loss: Pt;
  lossR: number;
  flows: Pt[][];
  pred: Pt[];
  targetA: Pt[];
  targetB: Pt[];
  predLabel: { at: Pt; anchor: "start" | "middle" | "end" };
  targetLabel: { at: Pt; anchor: "start" | "middle" | "end" };
}

const WIDE: Geometry = {
  width: 780,
  height: 420,
  font: 12,
  input: { x: 26, y: 150, cell: 14, dir: "col", label: [33, 138], anchor: "middle" },
  p2: { x: 72, y: 184, w: 92, h: 56 },
  perturb: { x: 214, y: 76, w: 128, h: 50 },
  student: { x: 388, y: 56, w: 158, h: 90 },
  teacher: { x: 388, y: 276, w: 158, h: 90 },
  ema: { path: [[467, 146], [467, 270]], label: [478, 204], anchor: "start" },
  gate: [618, 321],
  gateLabel: [618, 358],
  gateAnchor: "middle",
  loss: [716, 211],
  lossR: 32,
  flows: [
    [[40, 212], [72, 212]],
    [[164, 212], [190, 212], [190, 101], [214, 101]],
    [[190, 212], [190, 321], [388, 321]],
    [[342, 101], [388, 101]],
  ],
  pred: [[546, 101], [716, 101], [716, 179]],
  targetA: [[546, 321], [618, 321]],
  targetB: [[618, 321], [716, 321], [716, 243]],
  predLabel: { at: [560, 91], anchor: "start" },
  targetLabel: { at: [228, 311], anchor: "start" },
};

const TALL: Geometry = {
  width: 360,
  height: 660,
  font: 13,
  input: { x: 124, y: 30, cell: 14, dir: "row", label: [180, 20], anchor: "middle" },
  p2: { x: 130, y: 72, w: 100, h: 52 },
  perturb: { x: 16, y: 176, w: 148, h: 52 },
  student: { x: 16, y: 300, w: 148, h: 92 },
  teacher: { x: 196, y: 300, w: 148, h: 92 },
  ema: { path: [[164, 346], [196, 346]], label: [180, 334], anchor: "middle" },
  gate: [270, 470],
  gateLabel: [242, 474],
  gateAnchor: "end",
  loss: [180, 612],
  lossR: 30,
  flows: [
    [[180, 44], [180, 72]],
    [[180, 124], [180, 148], [90, 148], [90, 176]],
    [[180, 148], [270, 148], [270, 300]],
    [[90, 228], [90, 300]],
  ],
  pred: [[90, 392], [90, 612], [150, 612]],
  targetA: [[270, 392], [270, 470]],
  targetB: [[270, 470], [270, 612], [210, 612]],
  predLabel: { at: [98, 430], anchor: "start" },
  targetLabel: { at: [278, 250], anchor: "start" },
};

/** Deterministic decorative "signal strength" cells for the input glyph. */
const INPUT_CELLS = [0.85, 0.15, 0.55, 0, 0.7, 0.3, 0, 0.95];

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
        <path d={d} fill="none" strokeWidth={1.4} strokeDasharray={dashed ? "4 4" : undefined} />
        <path d={head} fill="none" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    );
  }
  return (
    <g className={className}>
      <motion.path
        d={d}
        fill="none"
        strokeWidth={1.4}
        strokeDasharray={dashed ? "4 4" : undefined}
        initial={{ pathLength: 0, opacity: 0 }}
        whileInView={{ pathLength: 1, opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: DURATION.slow, ease: EASE_OUT_EXPO, delay }}
      />
      <motion.path
        d={head}
        fill="none"
        strokeWidth={1.4}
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
 * A pulse travelling along a polyline on a shared 0→1 clock. `stopAt` halts it
 * at the gate (an excluded pseudo-label); `dim` fades it after the gate (a
 * down-weighted one). Only transform and opacity change per frame.
 */
function Particle({
  clock,
  points,
  offset,
  stopAt,
  dimAfter,
  className,
}: {
  clock: MotionValue<number>;
  points: readonly Pt[];
  offset: number;
  stopAt?: number;
  dimAfter?: number;
  className: string;
}) {
  const phase = useTransform(clock, (c) => (c + offset) % 1);
  const at = (p: number) => pointAt(points, stopAt === undefined ? p : Math.min(p, stopAt));
  const x = useTransform(phase, (p) => at(p)[0]);
  const y = useTransform(phase, (p) => at(p)[1]);
  const opacity = useTransform(phase, (p) => {
    const fadeIn = Math.min(p / 0.08, 1);
    if (stopAt !== undefined) return p <= stopAt ? fadeIn : Math.max(0, 1 - (p - stopAt) / 0.1);
    const tail = Math.min((1 - p) / 0.08, 1);
    const dim = dimAfter !== undefined && p > dimAfter ? 0.35 : 1;
    return Math.min(fadeIn, tail) * dim;
  });
  return <motion.circle r={3.5} cx={0} cy={0} className={className} style={{ x, y, opacity }} />;
}

function NetworkGlyph({ b, dashed }: { b: BoxGeo; dashed?: boolean }) {
  const cols = [3, 4, 2];
  const left = b.x + b.w * 0.64;
  const span = b.w * 0.26;
  const top = b.y + 16;
  const height = b.h - 32;
  const nodes = cols.map((count, ci) =>
    Array.from({ length: count }, (_, ni): Pt => [left + (span * ci) / (cols.length - 1), top + (height * (ni + 1)) / (count + 1)]),
  );
  return (
    <g aria-hidden>
      {nodes.slice(0, -1).map((col, ci) =>
        col.flatMap((a, ai) =>
          nodes[ci + 1].map((p, bi) => (
            <line
              key={`${ci}-${ai}-${bi}`}
              x1={a[0]}
              y1={a[1]}
              x2={p[0]}
              y2={p[1]}
              className="stroke-violet/45"
              strokeWidth={0.8}
              strokeDasharray={dashed ? "2 2" : undefined}
            />
          )),
        ),
      )}
      {nodes.flat().map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={2.5} className="fill-background stroke-foreground/75" strokeWidth={1} />
      ))}
    </g>
  );
}

function Box({
  b,
  title,
  sub,
  font,
  kind,
}: {
  b: BoxGeo;
  title: string;
  sub: string;
  font: number;
  kind: "model" | "op";
}) {
  return (
    <g>
      <rect
        x={b.x}
        y={b.y}
        width={b.w}
        height={b.h}
        rx={kind === "model" ? 12 : 8}
        className={kind === "model" ? "fill-surface stroke-violet/50" : "fill-background stroke-foreground/30"}
        strokeWidth={1.2}
      />
      <text x={b.x + 12} y={b.y + (kind === "model" ? 28 : 21)} fontSize={kind === "model" ? font + 2 : font} className="fill-foreground font-sans font-medium">
        {title}
      </text>
      <text
        x={b.x + 12}
        y={b.y + (kind === "model" ? 46 : 37)}
        fontSize={font - 2.5}
        className="fill-muted-foreground font-mono uppercase"
        letterSpacing="0.08em"
      >
        {sub}
      </text>
    </g>
  );
}

function Schematic({ g, copy, label, className }: { g: Geometry; copy: MethodCopy; label: string; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { margin: "0px 0px -10% 0px" });
  const animated = !reduce;
  const clock = useMotionValue(0);

  // One shared clock; it only runs while the figure is on screen.
  useEffect(() => {
    if (!animated || !inView) return;
    const controls = animate(clock, [clock.get(), clock.get() + 1], { duration: 4.6, ease: "linear", repeat: Infinity });
    return () => controls.stop();
  }, [animated, inView, clock]);

  const target = [...g.targetA, ...g.targetB.slice(1)];
  const gateAt = polyLength(g.targetA) / polyLength(target);
  const fs = g.font;
  const wide = g.width >= 500;

  return (
    <svg ref={ref} role="img" aria-label={label} viewBox={`0 0 ${g.width} ${g.height}`} className={cn("h-auto w-full overflow-visible", className)}>
      {/* Input scan */}
      <g aria-hidden>
        <text x={g.input.label[0]} y={g.input.label[1]} textAnchor={g.input.anchor} fontSize={fs - 1} className="fill-muted-foreground font-mono">
          scan x
        </text>
        {INPUT_CELLS.map((v, i) => {
          const step = g.input.cell + 1;
          const x = g.input.dir === "col" ? g.input.x : g.input.x + i * step;
          const y = g.input.dir === "col" ? g.input.y + i * step : g.input.y;
          return (
            <g key={i}>
              <rect x={x} y={y} width={g.input.cell} height={g.input.cell} rx={2} className="fill-surface-2 stroke-hairline" />
              <rect x={x} y={y} width={g.input.cell} height={g.input.cell} rx={2} className="fill-violet" style={{ opacity: v * 0.85 }} />
            </g>
          );
        })}
      </g>

      {/* Edges */}
      <g aria-hidden>
        {g.flows.map((pts, i) => (
          <Edge key={i} points={pts} className="stroke-muted-foreground/75" delay={0.1 + i * 0.12} animated={animated} />
        ))}
        <Edge points={g.pred} className="stroke-foreground/70" delay={0.7} animated={animated} />
        <Edge points={target} className="stroke-violet" delay={0.8} animated={animated} />
        <Edge points={g.ema.path} className="stroke-signal" dashed delay={0.55} animated={animated} />
      </g>

      {/* Boxes */}
      <g aria-hidden>
        <Box b={g.p2} title={copy.p2} sub="standardize" font={fs} kind="op" />
        <Box b={g.perturb} title={copy.perturb} sub={copy.perturbSub} font={fs} kind="op" />
        <Box b={g.student} title={copy.student} sub={copy.studentSub} font={fs} kind="model" />
        <NetworkGlyph b={g.student} />
        {/* Teacher: a stack of five MC-dropout passes */}
        {[4, 3, 2, 1].map((k) => (
          <rect
            key={k}
            x={g.teacher.x + k * 4}
            y={g.teacher.y - k * 4}
            width={g.teacher.w}
            height={g.teacher.h}
            rx={12}
            className={cn("fill-surface stroke-violet/30", animated && "research-mc")}
            style={animated ? { animationDelay: `${k * 0.28}s` } : undefined}
            strokeDasharray="5 4"
          />
        ))}
        <Box b={g.teacher} title={copy.teacher} sub={copy.teacherSub} font={fs} kind="model" />
        <NetworkGlyph b={g.teacher} dashed />
      </g>

      {/* EMA */}
      <g aria-hidden>
        <text x={g.ema.label[0]} y={g.ema.label[1]} textAnchor={g.ema.anchor} fontSize={fs} className="fill-signal font-mono">
          EMA
        </text>
        {wide && copy.ema ? (
          <text x={g.ema.label[0]} y={g.ema.label[1] + 16} fontSize={fs - 1.5} className="fill-muted-foreground font-mono">
            {copy.ema}
          </text>
        ) : null}
      </g>

      {/* Edge labels */}
      <g aria-hidden className="font-mono">
        <text x={g.predLabel.at[0]} y={g.predLabel.at[1]} textAnchor={g.predLabel.anchor} fontSize={fs - 1.5} className="fill-muted-foreground">
          prediction
        </text>
        <text x={g.targetLabel.at[0]} y={g.targetLabel.at[1]} textAnchor={g.targetLabel.anchor} fontSize={fs - 1.5} className="fill-violet">
          {wide ? "clean scan → pseudo-target" : "clean scan"}
        </text>
      </g>

      {/* Particles: pass (bright), down-weighted (dim after the gate), excluded (stop at the gate) */}
      {animated ? (
        <g aria-hidden>
          <Particle clock={clock} points={g.pred} offset={0} className="fill-foreground" />
          <Particle clock={clock} points={g.pred} offset={0.5} className="fill-foreground" />
          <Particle clock={clock} points={target} offset={0.05} className="fill-violet" />
          <Particle clock={clock} points={target} offset={0.3} stopAt={gateAt} className="fill-muted-foreground" />
          <Particle clock={clock} points={target} offset={0.55} dimAfter={gateAt} className="fill-violet" />
          <Particle clock={clock} points={target} offset={0.8} className="fill-violet" />
        </g>
      ) : null}

      {/* Reliability gate */}
      <g aria-hidden>
        <rect
          x={g.gate[0] - 13}
          y={g.gate[1] - 13}
          width={26}
          height={26}
          rx={3}
          transform={`rotate(45 ${g.gate[0]} ${g.gate[1]})`}
          className="fill-background stroke-violet"
          strokeWidth={1.5}
        />
        <text x={g.gate[0]} y={g.gate[1] + 4.5} textAnchor="middle" fontSize={fs + 1} className="fill-violet font-mono">
          g
        </text>
        <text x={g.gateLabel[0]} y={g.gateLabel[1]} textAnchor={g.gateAnchor} fontSize={fs - 1.5} className="fill-foreground font-mono">
          {copy.gate}
        </text>
        {wide && copy.gateSub ? (
          <text x={g.gateLabel[0]} y={g.gateLabel[1] + 15} textAnchor={g.gateAnchor} fontSize={fs - 2.5} className="fill-muted-foreground font-mono">
            {copy.gateSub}
          </text>
        ) : null}
      </g>

      {/* Consistency loss */}
      <g aria-hidden>
        <circle cx={g.loss[0]} cy={g.loss[1]} r={g.lossR} className="fill-surface stroke-foreground/45" />
        <text x={g.loss[0]} y={g.loss[1] - 1} textAnchor="middle" fontSize={fs + 6} className="fill-foreground font-display italic">
          ℓ
        </text>
        <text x={g.loss[0]} y={g.loss[1] + 14} textAnchor="middle" fontSize={fs - 3} className="fill-muted-foreground font-mono uppercase">
          cons
        </text>
      </g>
    </svg>
  );
}

export function MethodDiagram({ copy, label }: { copy: MethodCopy; label: string }) {
  return (
    <div>
      <Schematic g={WIDE} copy={copy} label={label} className="hidden sm:block" />
      <Schematic g={TALL} copy={copy} label={label} className="mx-auto max-w-[360px] sm:hidden" />
      <ul aria-hidden className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-violet/15 pt-4 font-mono text-[0.68rem] text-muted-foreground">
        <li className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-violet" /> pseudo-target passes
        </li>
        <li className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-violet/40" /> down-weighted
        </li>
        <li className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-muted-foreground" /> gated out
        </li>
        <li className="flex items-center gap-2">
          <span className="h-px w-4 border-t border-dashed border-signal" /> EMA weight update
        </li>
      </ul>
    </div>
  );
}
