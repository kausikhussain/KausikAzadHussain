"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { FlaskConical, Shuffle } from "lucide-react";
import {
  alphaFromSlider,
  meanTeacherStats,
  simulateMeanTeacher,
  sliderFromAlpha,
  timeConstant,
} from "@/lib/lab/ema";
import { Bench, FrameCorners, type BenchSource } from "./bench";
import { ActionButton, Legend, RangeControl, Readouts, RunState, SwitchControl, useSettled } from "./controls";
import { useBenchRuntime, useCanvasLayer, type DrawFn } from "./use-canvas-layer";

/* -------------------------------------------------------------------------- */
/*  Plot geometry                                                               */
/* -------------------------------------------------------------------------- */

const STEPS = 400;
const VB_W = 400;
const VB_H = 100;
/** Value domain shown on the y axis. */
const Y0 = -0.5;
const Y1 = 2.1;
/** Vertical padding inside the plot, in % of its height. */
const PAD = 4;
const Y_TICKS = [0, 0.5, 1, 1.5, 2];
const X_TICKS = [0, 100, 200, 300, 400];

const DEFAULT_ALPHA = 0.99;
/** Playhead speed (steps per second) and the rest at the end of each sweep. */
const RATE = 60;
const REST = 1.2;

const xAt = (i: number) => (i / (STEPS - 1)) * VB_W;
/** Value → % of plot height (top = 0). */
const yPct = (v: number) => {
  const c = Math.min(Y1, Math.max(Y0, v));
  return PAD + (1 - (c - Y0) / (Y1 - Y0)) * (100 - 2 * PAD);
};
const n1 = (v: number) => v.toFixed(1);
const signed = (v: number) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(2);
const TAU = Math.PI * 2;
const STEP_LABELS = Array.from({ length: STEPS }, (_, i) => `t ${String(i).padStart(3, "0")}`);

function polyline(values: Float64Array): string {
  let s = "";
  for (let i = 0; i < values.length; i++) s += `${n1(xAt(i))},${n1(yPct(values[i]))} `;
  return s;
}

/** Zero-length round-capped segments render as dots that stay round under preserveAspectRatio="none". */
function dots(values: Float64Array, keep: (i: number) => boolean): string {
  let s = "";
  for (let i = 0; i < values.length; i++) if (keep(i)) s += `M${n1(xAt(i))} ${n1(yPct(values[i]))}h0`;
  return s;
}

/* -------------------------------------------------------------------------- */
/*  Component                                                                   */
/* -------------------------------------------------------------------------- */

export function TeacherBench({
  source,
  gateFormula,
  manuscriptAlpha,
  className,
}: {
  source: BenchSource;
  /** The manuscript's uncertainty-weight equation, shown beside the toy. */
  gateFormula?: string;
  /** α used in the manuscript (a method setting, not a result), marked on the slider. */
  manuscriptAlpha?: number;
  className?: string;
}) {
  const uid = useId();
  const [u, setU] = useState(() => sliderFromAlpha(DEFAULT_ALPHA));
  const [gate, setGate] = useState(false);
  const [seed, setSeed] = useState(1);
  const { ref, live, reduce } = useBenchRuntime<HTMLDivElement>();

  // Round α to 3 decimals so the read-out and the simulation agree exactly.
  const alpha = Math.round(alphaFromSlider(u) * 1000) / 1000;
  const run = useMemo(() => simulateMeanTeacher({ steps: STEPS, alpha, gate, seed }), [alpha, gate, seed]);
  const stats = useMemo(() => meanTeacherStats(run), [run]);

  const plot = useMemo(() => {
    const shiftX = xAt(run.shiftAt);
    return {
      student: polyline(run.student),
      teacher: polyline(run.teacher),
      target: `M0 ${n1(yPct(run.target[0]))}H${n1(shiftX)}V${n1(yPct(run.target[STEPS - 1]))}H${VB_W}`,
      reliable: dots(run.pseudo, (i) => !run.unreliable[i]),
      accepted: dots(run.pseudo, (i) => run.unreliable[i] === 1 && run.weight[i] >= 0.1),
      ignored: dots(run.pseudo, (i) => run.unreliable[i] === 1 && run.weight[i] < 0.1),
      shiftX,
    };
  }, [run]);

  /* ------------------------------- playhead ------------------------------- */

  const t0 = useRef(0);
  const font = useRef({ family: "", css: "" });
  const weightLabels = useMemo(() => Array.from(run.weight, (v) => `w ${v.toFixed(2)}`), [run]);
  useEffect(() => {
    if (live) t0.current = performance.now();
  }, [live]);

  const draw: DrawFn = (ctx, w, h, now, p) => {
    if (!live) return; // static: the full trajectories are already drawn
    const period = STEPS / RATE + REST;
    const el = ((now - t0.current) / 1000) % period;
    const i = Math.min(STEPS - 1, Math.floor(el * RATE));
    const x = (xAt(i) / VB_W) * w;
    const ky = h / 100;

    // Glowing trail on the teacher curve behind the playhead.
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = p.signal;
    ctx.lineWidth = 5;
    ctx.globalAlpha = 0.18;
    ctx.beginPath();
    const from = Math.max(0, i - 36);
    for (let k = from; k <= i; k++) {
      const kx = (xAt(k) / VB_W) * w;
      if (k === from) ctx.moveTo(kx, yPct(run.teacher[k]) * ky);
      else ctx.lineTo(kx, yPct(run.teacher[k]) * ky);
    }
    ctx.stroke();

    // Scan line.
    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = p.fg;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(Math.round(x) + 0.5, 0);
    ctx.lineTo(Math.round(x) + 0.5, h);
    ctx.stroke();

    // The pseudo-target at this step, ringed by how much the gate trusts it.
    const bad = run.unreliable[i] === 1;
    ctx.globalAlpha = 0.25 + 0.75 * run.weight[i];
    ctx.strokeStyle = bad ? p.warning : p.muted;
    ctx.beginPath();
    ctx.arc(x, yPct(run.pseudo[i]) * ky, 4 + 4 * run.weight[i], 0, TAU);
    ctx.stroke();

    // Student and teacher at this step.
    ctx.globalAlpha = 1;
    ctx.fillStyle = p.fg;
    ctx.beginPath();
    ctx.arc(x, yPct(run.student[i]) * ky, 2.6, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = p.signal;
    ctx.beginPath();
    ctx.arc(x, yPct(run.teacher[i]) * ky, 8, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(x, yPct(run.teacher[i]) * ky, 3.6, 0, TAU);
    ctx.fill();

    // Step tag (label strings are prebuilt so the loop does not allocate).
    const f = font.current;
    if (f.family !== p.mono) {
      f.family = p.mono;
      f.css = `500 10px ${p.mono}`;
    }
    ctx.font = f.css;
    ctx.fillStyle = p.muted;
    ctx.textBaseline = "top";
    const right = x > w - 90;
    ctx.textAlign = right ? "right" : "left";
    ctx.fillText(STEP_LABELS[i], x + (right ? -6 : 6), 6);
    if (gate) {
      ctx.fillStyle = bad ? p.warning : p.muted;
      ctx.fillText(weightLabels[i], x + (right ? -6 : 6), 19);
    }
    ctx.textAlign = "left";
  };

  const { canvasRef, redraw } = useCanvasLayer(draw, live);
  useEffect(() => {
    if (!live) redraw();
  }, [live, redraw]);

  /* ------------------------------- read-outs ------------------------------- */

  const horizon = Math.round(timeConstant(alpha));
  const lagText = stats.lag === null ? `> ${STEPS - run.shiftAt} steps` : `${stats.lag} steps`;
  const summary =
    `Toy run with teacher α ${alpha.toFixed(3)}, uncertainty gate ${gate ? "on" : "off"}. ` +
    `The teacher is ${stats.smoothing.toFixed(1)} times smoother than the student, ` +
    `takes ${lagText} to cover 63% of the target shift, and ends with a bias of ${signed(stats.teacherBias)}.` +
    (gate ? ` The gate ignored ${stats.suppressed} of ${stats.unreliableCount} unreliable pseudo-targets.` : "");
  const announced = useSettled(summary, 500);

  const figureLabel =
    `Toy line chart over ${STEPS} steps. Dots are noisy pseudo-targets; amber dots come from an unreliable, biased source. ` +
    "The thin line is the student, the thick cyan line is the EMA teacher, and the dashed line is the true value, which drops halfway through. " +
    "An illustration of the update rule only, not the manuscript's model or results. " +
    summary;

  const ticks = [
    { at: 0, label: "0.9" },
    { at: 0.5, label: "0.99" },
    { at: 1, label: "0.999" },
    ...(manuscriptAlpha ? [{ at: sliderFromAlpha(manuscriptAlpha), label: "paper" }] : []),
  ];

  return (
    <Bench
      id="exp-03"
      code="EXP-03"
      kicker="EMA teacher · uncertainty gate"
      title="Mean Teacher, gated"
      layout="split"
      description={
        <>
          A student chases noisy pseudo-targets; a teacher keeps an exponential moving average of the student,
          θ_t ← α·θ_t + (1 − α)·θ_s. Raise α and the teacher gets smoother but slower to follow the shift halfway
          through. Some targets come from an unreliable, biased source; switch on the uncertainty gate and each
          update is scaled by exp(−σ²/τ), so high-variance targets barely move the student.
        </>
      }
      source={source}
      aside={
        <>
          {gateFormula ? (
            <figure className="mt-4 border-l border-signal/40 pl-3.5">
              <figcaption className="label-mono text-[0.6rem]">Uncertainty weight · manuscript</figcaption>
              <blockquote className="mt-1.5 whitespace-pre-wrap font-mono text-[0.72rem] leading-relaxed text-muted-foreground">
                {gateFormula}
              </blockquote>
            </figure>
          ) : null}
          <p className="mt-5 flex items-start gap-2.5 rounded-xl border border-dashed border-warning/50 bg-warning/[0.06] px-3.5 py-2.5 text-[0.8rem] leading-snug text-foreground">
            <FlaskConical aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
            <span>
              <span className="label-mono mb-1 block text-[0.6rem] text-warning">Toy illustration</span>
              One number stands in for a network and the pseudo-targets are synthetic. This shows how the update rules
              behave, not the paper&apos;s model, data or results.
            </span>
          </p>
        </>
      }
      footnote={`Runs in your browser. A toy of the update rules, simplified from ${source.title}'s method as described in the manuscript. Not its model, data or results.`}
      status={<RunState live={live} reduce={reduce} />}
      className={className}
    >
      <div className="relative">
        <FrameCorners />
        <div ref={ref} className="relative aspect-[4/3] w-full overflow-hidden bg-background/50 sm:aspect-[2/1]">
          {/* Plot body, inset to leave room for the axis labels */}
          <div className="absolute inset-y-3 left-9 right-3 sm:left-10">
            <svg
              role="img"
              aria-label={figureLabel}
              viewBox={`0 0 ${VB_W} ${VB_H}`}
              preserveAspectRatio="none"
              className="absolute inset-0 size-full overflow-visible"
            >
              <g aria-hidden fill="none">
                {Y_TICKS.map((v) => (
                  <line
                    key={v}
                    x1={0}
                    x2={VB_W}
                    y1={yPct(v)}
                    y2={yPct(v)}
                    className={v === 0 ? "stroke-foreground/20" : "stroke-foreground/[0.07]"}
                    strokeWidth={1}
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
                <line
                  x1={plot.shiftX}
                  x2={plot.shiftX}
                  y1={0}
                  y2={VB_H}
                  className="stroke-foreground/25"
                  strokeDasharray="2 3"
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                />

                {/* Pseudo-targets */}
                <path d={plot.reliable} className="stroke-muted-foreground" strokeOpacity={0.4} strokeWidth={2.5} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                <path d={plot.accepted} className="stroke-warning" strokeOpacity={0.85} strokeWidth={3.2} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                <path d={plot.ignored} className="stroke-warning" strokeOpacity={0.22} strokeWidth={3.2} strokeLinecap="round" vectorEffect="non-scaling-stroke" />

                {/* True value */}
                <path d={plot.target} className="stroke-foreground/60" strokeDasharray="5 4" strokeWidth={1.25} vectorEffect="non-scaling-stroke" />

                {/* Student and teacher */}
                <polyline points={plot.student} className="stroke-foreground/75" strokeWidth={1} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                <polyline points={plot.teacher} className="stroke-signal" strokeOpacity={0.18} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                <polyline points={plot.teacher} className="stroke-signal" strokeWidth={2.25} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              </g>
            </svg>
            <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 size-full" />

            {/* Axis annotations (HTML so text never stretches with the plot) */}
            <div aria-hidden className="pointer-events-none absolute inset-0 font-mono text-[0.58rem] text-muted-foreground">
              {Y_TICKS.map((v) => (
                <span
                  key={v}
                  className="absolute -left-2 -translate-x-full -translate-y-1/2 tabular-nums"
                  style={{ top: `${yPct(v)}%` }}
                >
                  {v.toFixed(1)}
                </span>
              ))}
              {X_TICKS.map((t) => (
                <span
                  key={t}
                  className="absolute bottom-1 hidden -translate-x-1/2 tabular-nums sm:block"
                  style={{ left: `${(Math.min(t, STEPS - 1) / (STEPS - 1)) * 100}%` }}
                >
                  {t === 0 ? "" : t}
                </span>
              ))}
              <span
                className="absolute top-1 ml-1.5 uppercase tracking-[0.14em]"
                style={{ left: `${(plot.shiftX / VB_W) * 100}%` }}
              >
                target shifts
              </span>
              <span className="absolute bottom-1 left-1 uppercase tracking-[0.14em]">step →</span>
            </div>
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {announced}
      </p>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] items-end gap-x-8 gap-y-4 md:grid-cols-[minmax(0,1fr)_auto]">
        <RangeControl
          id={`${uid}-alpha`}
          label="Teacher decay α"
          value={u}
          min={0}
          max={1}
          step={0.005}
          onChange={setU}
          display={`α = ${alpha.toFixed(3)}`}
          valueText={`alpha ${alpha.toFixed(3)}, averaging horizon about ${horizon} steps`}
          ticks={ticks}
        />
        <div className="flex flex-wrap items-center gap-2">
          <SwitchControl label="Uncertainty gate" checked={gate} onChange={setGate} />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>
            <Shuffle aria-hidden />
            New noise
          </ActionButton>
        </div>
      </div>

      <Readouts
        className="mt-6"
        items={[
          { label: "Horizon 1/(1−α)", value: `≈ ${horizon} steps`, note: `α = ${alpha.toFixed(3)}`, tone: "signal" },
          { label: "Smoothing", value: `${stats.smoothing.toFixed(1)}×`, note: "student ÷ teacher roughness" },
          { label: "Lag after shift", value: lagText, note: "teacher covers 63 % of the gap" },
          {
            label: "Teacher bias",
            value: signed(stats.teacherBias),
            note: "last quarter vs true value",
            tone: Math.abs(stats.teacherBias) > 0.05 ? "warning" : undefined,
          },
          {
            label: "Gate",
            value: gate ? `${stats.suppressed}/${stats.unreliableCount} ignored` : "Off",
            note: gate ? "unreliable targets, weight < 0.1" : `${stats.unreliableCount} unreliable targets admitted`,
          },
        ]}
      />
      <Legend
        className="mt-4"
        items={[
          { swatch: <span className="h-0.5 w-5 rounded-full bg-signal" />, label: "teacher θ_t (EMA)" },
          { swatch: <span className="h-px w-5 bg-foreground/75" />, label: "student θ_s" },
          { swatch: <span className="w-5 border-t border-dashed border-foreground/60" />, label: "true value" },
          { swatch: <span className="size-1.5 rounded-full bg-muted-foreground/60" />, label: "pseudo-target" },
          { swatch: <span className="size-1.5 rounded-full bg-warning" />, label: "unreliable target" },
        ]}
      />
    </Bench>
  );
}
