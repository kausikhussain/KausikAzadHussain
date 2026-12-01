"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { ModeToggle } from "./plate";

/**
 * Fig. R3: how the reliability gate treats teacher pseudo-labels.
 * Six synthetic unlabelled scans, each with five MC-dropout coordinate
 * predictions, a floor distribution and an AP-overlap ratio. The weight is
 * computed with the manuscript's own formulas:
 *   w_unc = exp(−σ̂²_pos / τ_pos) · (1 − H̃_F),  w_overlap = I(r ≥ γ_ov),  g = w_overlap · w_unc.
 * The inputs are invented for illustration; nothing here is a measured result.
 */

interface Sample {
  id: string;
  /** Spread of the MC coordinate predictions (normalized units²). */
  variance: number;
  /** Mean floor distribution over four floors. */
  floors: [number, number, number, number];
  /** Fraction of the scan's active APs seen in labelled data. */
  overlap: number;
}

const SAMPLES: Sample[] = [
  { id: "U1", variance: 0.0004, floors: [0.03, 0.92, 0.03, 0.02], overlap: 0.61 },
  { id: "U2", variance: 0.0018, floors: [0.05, 0.82, 0.09, 0.04], overlap: 0.44 },
  { id: "U3", variance: 0.0075, floors: [0.22, 0.31, 0.28, 0.19], overlap: 0.37 },
  { id: "U4", variance: 0.0006, floors: [0.02, 0.04, 0.9, 0.04], overlap: 0.01 },
  { id: "U5", variance: 0.0008, floors: [0.04, 0.9, 0.04, 0.02], overlap: 0.52 },
  { id: "U6", variance: 0.0062, floors: [0.88, 0.07, 0.03, 0.02], overlap: 0.29 },
];

function normEntropy(q: readonly number[], eps = 1e-8): number {
  const h = -q.reduce((s, p) => s + p * Math.log(p + eps), 0);
  return h / Math.log(q.length);
}

function weights(s: Sample, tau: number, gamma: number) {
  const wOverlap = s.overlap >= gamma ? 1 : 0;
  const wUnc = Math.exp(-s.variance / tau) * (1 - normEntropy(s.floors));
  return { wOverlap, wUnc, g: wOverlap * wUnc };
}

type Mode = "fixed" | "gated";

/** Five MC-dropout predictions around their mean, deterministic per sample. */
function Scatter({ s, passes, size = 64 }: { s: Sample; passes: number; size?: number }) {
  const c = size / 2;
  const r = Math.sqrt(s.variance) * 260;
  const seed = s.id.charCodeAt(1);
  const pts = Array.from({ length: passes }, (_, k) => {
    const a = (k / passes) * Math.PI * 2 + seed;
    const rr = r * (0.55 + 0.45 * ((k * 7 + seed) % 5) / 4);
    // Rounded so server and client markup always match.
    return [Math.round((c + Math.cos(a) * rr) * 100) / 100, Math.round((c + Math.sin(a) * rr) * 100) / 100] as const;
  });
  return (
    <svg aria-hidden viewBox={`0 0 ${size} ${size}`} className="size-14 shrink-0 sm:size-16">
      <circle cx={c} cy={c} r={c - 2} className="fill-none stroke-foreground/10" />
      <circle cx={c} cy={c} r={(c - 2) / 2} className="fill-none stroke-foreground/10" strokeDasharray="2 3" />
      <line x1={c} x2={c} y1={4} y2={size - 4} className="stroke-foreground/10" />
      <line y1={c} y2={c} x1={4} x2={size - 4} className="stroke-foreground/10" />
      <circle cx={c} cy={c} r={Math.max(r, 3)} className="fill-violet/10 stroke-violet/50" strokeWidth={0.8} />
      {pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={2.3} className="fill-foreground" />
      ))}
      <path d={`M${c - 4} ${c}h8M${c} ${c - 4}v8`} className="stroke-violet" strokeWidth={1.6} />
    </svg>
  );
}

function FloorBars({ q }: { q: readonly number[] }) {
  return (
    <span aria-hidden className="flex h-10 items-stretch gap-1">
      {q.map((p, i) => (
        <span key={i} className="flex w-2 items-end rounded-t-sm bg-foreground/[0.08]">
          <span className="block w-full rounded-t-sm bg-violet/85" style={{ height: `${Math.max(4, p * 100)}%` }} />
        </span>
      ))}
    </span>
  );
}

export function UncertaintyGate({
  tau,
  gamma,
  passes,
  equationRef,
}: {
  tau: number;
  gamma: number;
  passes: number;
  equationRef?: string;
}) {
  const [mode, setMode] = useState<Mode>("gated");

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ModeToggle
          label="Consistency weighting"
          value={mode}
          onChange={setMode}
          options={[
            { value: "fixed", label: "Fixed weight" },
            { value: "gated", label: "Gated" },
          ]}
        />
        {equationRef ? <span className="label-mono text-[0.6rem] text-violet">{equationRef}</span> : null}
      </div>

      <p aria-live="polite" className="text-[0.95rem] leading-relaxed text-ink-soft">
        {mode === "fixed"
          ? "A fixed consistency weight trusts every teacher pseudo-label equally, including scans the teacher is unsure about and scans from places the labelled data never covered."
          : `The gate multiplies a hard AP-overlap check by a soft weight that falls as the ${passes} MC-dropout predictions spread out or the floor distribution flattens.`}
      </p>

      <div className="hidden grid-cols-[2.25rem_4rem_3rem_4.5rem_1fr] gap-3 border-b border-violet/15 pb-2 font-mono text-[0.6rem] tracking-[0.14em] text-muted-foreground uppercase sm:grid">
        <span>Scan</span>
        <span>MC ×{passes}</span>
        <span>Floor</span>
        <span>Overlap</span>
        <span>Weight on ℓ_cons</span>
      </div>

      <ol aria-label="Unlabelled scans and the weight the gate gives each" className="space-y-3 sm:space-y-2">
        {SAMPLES.map((s) => {
          const w = weights(s, tau, gamma);
          const g = mode === "fixed" ? 1 : w.g;
          const verdict =
            mode === "fixed" ? "Full weight" : w.wOverlap === 0 ? "Gated out" : g >= 0.5 ? "Strong weight" : "Down-weighted";
          return (
            <li
              key={s.id}
              className="grid grid-cols-[2.25rem_auto_1fr] items-center gap-x-3 gap-y-2 rounded-lg px-1 py-1 sm:grid-cols-[2.25rem_4rem_3rem_4.5rem_1fr]"
            >
              <span className="font-mono text-xs text-foreground">{s.id}</span>
              <Scatter s={s} passes={passes} />
              <span className="flex items-center gap-3 sm:contents">
                <FloorBars q={s.floors} />
                <span
                  className={cn(
                    "inline-flex h-7 w-fit items-center rounded-full border px-2.5 font-mono text-[0.62rem] tracking-[0.1em] uppercase",
                    s.overlap >= gamma ? "border-violet/40 text-foreground" : "border-dashed border-warning/60 text-warning",
                  )}
                >
                  {s.overlap >= gamma ? "Pass" : "Fail"}
                </span>
              </span>
              <span className="col-span-3 min-w-0 sm:col-span-1">
                <span className="flex items-center justify-between gap-3">
                  <span
                    className={cn(
                      "font-mono text-[0.66rem] tracking-[0.12em] uppercase",
                      verdict === "Gated out" ? "text-warning" : verdict === "Down-weighted" ? "text-muted-foreground" : "text-foreground",
                    )}
                  >
                    {verdict}
                  </span>
                </span>
                <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-foreground/[0.07]">
                  <span
                    className={cn(
                      "block h-full origin-left rounded-full transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]",
                      mode === "fixed" ? "bg-foreground/60" : "bg-violet",
                    )}
                    style={{ transform: `scaleX(${Math.max(g, 0).toFixed(3)})` }}
                  />
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
