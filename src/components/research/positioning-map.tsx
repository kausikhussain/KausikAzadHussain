"use client";

import { useId, useMemo, useState, type PointerEvent } from "react";
import { cn } from "@/lib/utils";
import {
  ACCESS_POINTS,
  DEVICE_B_OFFSET,
  contourPath,
  levelsFor,
  p2,
  p2Field,
  rawField,
  sampleGrid,
  scanAt,
  type Pt,
} from "./geometry";
import { ModeToggle } from "./plate";

type Mode = "raw" | "p2";

interface Layout {
  w: number;
  h: number;
  nx: number;
  ny: number;
  font: number;
}

const WIDE: Layout = { w: 900, h: 540, nx: 66, ny: 40, font: 13 };
const TALL: Layout = { w: 520, h: 640, nx: 40, ny: 50, font: 17 };

/** Interior walls in normalized coordinates (door gaps are the missing spans). */
const WALLS: readonly [Pt, Pt][] = [
  [[0, 0.44], [0.2, 0.44]],
  [[0.27, 0.44], [0.5, 0.44]],
  [[0.58, 0.44], [0.78, 0.44]],
  [[0.86, 0.44], [1, 0.44]],
  [[0, 0.58], [0.12, 0.58]],
  [[0.2, 0.58], [0.6, 0.58]],
  [[0.68, 0.58], [1, 0.58]],
  [[0.36, 0], [0.36, 0.44]],
  [[0.64, 0], [0.64, 0.44]],
  [[0.52, 0.58], [0.52, 1]],
];

const ROOMS: readonly { at: Pt; label: string }[] = [
  { at: [0.02, 0.05], label: "R-01" },
  { at: [0.38, 0.05], label: "R-02" },
  { at: [0.66, 0.05], label: "R-03" },
  { at: [0.02, 0.63], label: "R-04" },
  { at: [0.54, 0.63], label: "R-05" },
  { at: [0.02, 0.5], label: "CORRIDOR" },
];

/** Preset measurement spots (normalized). */
const SPOTS: readonly Pt[] = [
  [0.56, 0.51],
  [0.2, 0.32],
  [0.86, 0.86],
];

interface Contours {
  rawA: string[];
  rawB: string[];
  p2A: string[];
  p2B: string[];
}

function buildContours(l: Layout): Contours {
  const rawA = sampleGrid(l.nx, l.ny, rawField(0));
  const rawB = sampleGrid(l.nx, l.ny, rawField(DEVICE_B_OFFSET));
  const p2A = sampleGrid(l.nx, l.ny, p2Field(0));
  const p2B = sampleGrid(l.nx, l.ny, p2Field(DEVICE_B_OFFSET));
  // Both devices are contoured at the SAME levels, so any offset shows as a shift.
  const rawLevels = levelsFor(rawA, 7, 0.2, 0.985);
  const p2Levels = levelsFor(p2A, 7, 0.2, 0.985);
  return {
    rawA: rawLevels.map((lv) => contourPath(rawA, lv, l.w, l.h)),
    rawB: rawLevels.map((lv) => contourPath(rawB, lv, l.w, l.h)),
    p2A: p2Levels.map((lv) => contourPath(p2A, lv, l.w, l.h)),
    p2B: p2Levels.map((lv) => contourPath(p2B, lv, l.w, l.h)),
  };
}

/* -------------------------------------------------------------------------- */
/*  Map                                                                        */
/* -------------------------------------------------------------------------- */

function ContourSet({ paths, device, visible }: { paths: string[]; device: "a" | "b"; visible: boolean }) {
  return (
    <g
      className={cn(
        "transition-opacity duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]",
        visible ? "opacity-100" : "opacity-0",
        device === "a" ? "stroke-violet" : "stroke-signal",
      )}
      fill="none"
      strokeLinecap="round"
    >
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          strokeWidth={i % 2 === 0 ? 1.5 : 0.8}
          strokeOpacity={device === "a" ? 0.35 + (i / paths.length) * 0.6 : 0.85}
          strokeDasharray={device === "b" ? "5 5" : undefined}
        />
      ))}
    </g>
  );
}

function FloorMap({
  layout,
  mode,
  probe,
  onProbe,
  label,
  className,
}: {
  layout: Layout;
  mode: Mode;
  probe: Pt;
  onProbe: (p: Pt) => void;
  label: string;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const { w, h, font } = layout;
  const contours = useMemo(() => buildContours(layout), [layout]);
  const X = (u: number) => u * w;
  const Y = (v: number) => v * h;
  const [px, py] = [X(probe[0]), Y(probe[1])];

  const onPointerDown = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    const u = Math.min(0.98, Math.max(0.02, (e.clientX - r.left) / r.width));
    const v = Math.min(0.98, Math.max(0.02, (e.clientY - r.top) / r.height));
    onProbe([u, v]);
  };

  const cols = "ABCDEFGHIJKL";
  const rows = 8;

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${w} ${h}`}
      onPointerDown={onPointerDown}
      data-cursor="view"
      data-cursor-label="Measure"
      className={cn("block h-auto w-full touch-manipulation select-none", className)}
    >
      <defs>
        <pattern id={`grid-${uid}`} width={w / 24} height={h / 16} patternUnits="userSpaceOnUse">
          <path d={`M ${w / 24} 0 L 0 0 0 ${h / 16}`} fill="none" className="stroke-foreground/[0.06]" strokeWidth={1} />
        </pattern>
        <radialGradient id={`glow-${uid}`}>
          <stop offset="0%" stopColor="var(--violet)" stopOpacity={0.42} />
          <stop offset="55%" stopColor="var(--violet)" stopOpacity={0.08} />
          <stop offset="100%" stopColor="var(--violet)" stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* Sheet + survey grid */}
      <rect width={w} height={h} className="fill-background/70" />
      <rect width={w} height={h} fill={`url(#grid-${uid})`} />

      {/* Heat glow under every access point */}
      <g aria-hidden>
        {ACCESS_POINTS.map(([u, v], k) => (
          <circle key={k} cx={X(u)} cy={Y(v)} r={Math.min(w, h) * 0.34} fill={`url(#glow-${uid})`} />
        ))}
      </g>

      {/* Topographic contour field: device A (solid violet) and device B (dashed cyan) */}
      <g aria-hidden>
        <ContourSet paths={contours.rawA} device="a" visible={mode === "raw"} />
        <ContourSet paths={contours.rawB} device="b" visible={mode === "raw"} />
        <ContourSet paths={contours.p2A} device="a" visible={mode === "p2"} />
        <ContourSet paths={contours.p2B} device="b" visible={mode === "p2"} />
      </g>

      {/* Walls */}
      <g aria-hidden className="stroke-foreground/55" strokeWidth={3} strokeLinecap="square">
        <rect x={1.5} y={1.5} width={w - 3} height={h - 3} fill="none" />
        {WALLS.map(([a, b], i) => (
          <line key={i} x1={X(a[0])} y1={Y(a[1])} x2={X(b[0])} y2={Y(b[1])} />
        ))}
      </g>

      {/* Room tags + survey coordinates */}
      <g aria-hidden className="fill-muted-foreground font-mono" fontSize={font - 3} letterSpacing="0.12em">
        {ROOMS.map((r) => (
          <text key={r.label} x={X(r.at[0]) + 6} y={Y(r.at[1]) + font}>
            {r.label}
          </text>
        ))}
        {w > 600
          ? Array.from(cols).map((c, i) => (
              <text key={c} x={((i + 0.5) * w) / cols.length} y={h - 8} textAnchor="middle" opacity={0.6}>
                {c}
              </text>
            ))
          : null}
        {w > 600
          ? Array.from({ length: rows }, (_, i) => (
              <text key={i} x={w - 10} y={((i + 0.5) * h) / rows + 4} textAnchor="end" opacity={0.6}>
                {String(i + 1).padStart(2, "0")}
              </text>
            ))
          : null}
      </g>

      {/* Measurement rays from the probe to every AP */}
      <g aria-hidden className="stroke-foreground/25" strokeWidth={1} strokeDasharray="2 5">
        {ACCESS_POINTS.map(([u, v], k) => (
          <line key={k} x1={px} y1={py} x2={X(u)} y2={Y(v)} />
        ))}
      </g>

      {/* Access points with radiating rings (CSS animation; static with reduced motion) */}
      <g aria-hidden>
        {ACCESS_POINTS.map(([u, v], k) => (
          <g key={k} transform={`translate(${X(u)} ${Y(v)})`}>
            {[0, 1, 2].map((ring) => (
              <circle
                key={ring}
                r={font * 2.4}
                className="research-ping fill-none stroke-violet"
                strokeWidth={1}
                style={{ animationDelay: `${ring * 1.1 + k * 0.37}s` }}
              />
            ))}
            <rect x={-font * 0.7} y={-font * 0.7} width={font * 1.4} height={font * 1.4} rx={3} className="fill-background stroke-violet" strokeWidth={1.5} />
            <circle r={font * 0.25} className="fill-violet" />
            <text y={-font * 1.25} textAnchor="middle" fontSize={font - 1} className="fill-foreground font-mono" letterSpacing="0.08em">
              AP{k + 1}
            </text>
          </g>
        ))}
      </g>

      {/* Probe: two phones measuring the same spot */}
      <g aria-hidden transform={`translate(${px} ${py})`} className="transition-transform duration-500">
        <circle r={font * 2.1} className="fill-none stroke-foreground/50" strokeDasharray="3 4" />
        <line x1={-font * 3} x2={font * 3} className="stroke-foreground/40" />
        <line y1={-font * 3} y2={font * 3} className="stroke-foreground/40" />
        <Phone x={-font * 1.55} letter="A" font={font} className="fill-violet" />
        <Phone x={font * 0.35} letter="B" font={font} className="fill-signal" />
        <text y={font * 3.6} textAnchor="middle" fontSize={font - 2} className="fill-foreground font-mono" letterSpacing="0.12em">
          SAME SPOT
        </text>
      </g>

      {/* Scale bar + north arrow (plan is ~48 m across in the toy model) */}
      <g aria-hidden className="fill-muted-foreground font-mono" fontSize={font - 3}>
        <g transform={`translate(${w * 0.04} ${h - font * 2.4})`}>
          <rect width={(w * 10) / 48} height={4} className="fill-foreground/70" />
          <rect width={(w * 5) / 48} height={4} className="fill-background stroke-foreground/70" />
          <text y={-6}>0</text>
          <text x={(w * 10) / 48} y={-6} textAnchor="end">
            10 m
          </text>
        </g>
        <g transform={`translate(${w - font * 2.6} ${font * 2.6})`}>
          <path d={`M0 ${-font * 1.2} L${font * 0.55} ${font * 0.6} L0 ${font * 0.2} L${-font * 0.55} ${font * 0.6} Z`} className="fill-foreground/70" />
          <text y={font * 1.9} textAnchor="middle">
            N
          </text>
        </g>
      </g>
    </svg>
  );
}

function Phone({ x, letter, font, className }: { x: number; letter: string; font: number; className: string }) {
  const pw = font * 1.2;
  const ph = font * 1.9;
  return (
    <g transform={`translate(${x} ${-ph / 2})`}>
      <rect width={pw} height={ph} rx={3} className={className} />
      <text x={pw / 2} y={ph / 2 + font * 0.32} textAnchor="middle" fontSize={font - 3} className="fill-background font-mono font-semibold">
        {letter}
      </text>
    </g>
  );
}

/* -------------------------------------------------------------------------- */
/*  Readout                                                                    */
/* -------------------------------------------------------------------------- */

const RAW_FLOOR = -100;
const RAW_CEIL = -30;

function Readout({ mode, probe }: { mode: Mode; probe: Pt }) {
  const a = scanAt(probe[0], probe[1], 0);
  const b = scanAt(probe[0], probe[1], DEVICE_B_OFFSET);
  const norm = (x: number) => Math.min(1, Math.max(0.02, (x - RAW_FLOOR) / (RAW_CEIL - RAW_FLOOR)));
  const va = mode === "raw" ? a.map(norm) : p2(a);
  const vb = mode === "raw" ? b.map(norm) : p2(b);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="label-mono text-[0.62rem]">Scan at the spot</p>
        <p className="font-mono text-[0.62rem] tracking-[0.14em] text-muted-foreground uppercase">
          {mode === "raw" ? "dBm (relative)" : "x̃ ∈ feature range"}
        </p>
      </div>
      <ul className="mt-4 space-y-3" aria-hidden>
        {ACCESS_POINTS.map((_, k) => (
          <li key={k} className="grid grid-cols-[2.75rem_1fr] items-center gap-3">
            <span className="font-mono text-xs text-foreground">AP{k + 1}</span>
            <span className="space-y-1">
              <Bar value={va[k]} className="bg-violet" />
              <Bar value={vb[k]} className="bg-[repeating-linear-gradient(135deg,var(--signal)_0_3px,transparent_3px_5px)] ring-1 ring-signal/70 ring-inset" />
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[0.68rem] text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-4 rounded-sm bg-violet" /> Phone A (reference)
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-4 rounded-sm bg-[repeating-linear-gradient(135deg,var(--signal)_0_3px,transparent_3px_5px)] ring-1 ring-signal/70" />
          Phone B (gain offset Δg)
        </span>
      </p>
    </div>
  );
}

function Bar({ value, className }: { value: number; className: string }) {
  return (
    <span className="block h-2.5 overflow-hidden rounded-full bg-foreground/[0.06]">
      <span
        className={cn("block h-full origin-left rounded-full transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]", className)}
        style={{ transform: `scaleX(${value.toFixed(3)})` }}
      />
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Figure                                                                     */
/* -------------------------------------------------------------------------- */

export function PositioningMap({ equationRef, scopeNote }: { equationRef?: string; scopeNote?: string }) {
  const [mode, setMode] = useState<Mode>("raw");
  const [probe, setProbe] = useState<Pt>(SPOTS[0]);

  const label =
    "Illustrative indoor-positioning map. A floor plan with five Wi-Fi access points; signal strength is drawn as topographic contour lines. " +
    "Two phones measure the same spot. Phone B reads every access point lower by the same gain offset. " +
    (mode === "raw"
      ? "Raw view: phone B's contours (dashed) sit inside phone A's (solid), so the same place looks different to each phone."
      : "P² view: after per-scan standardization the offset cancels, and the two phones' contours coincide.");

  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-12 lg:gap-8">
      <div className="relative min-w-0 overflow-hidden rounded-xl border border-violet/20 lg:col-span-8">
        <p className="flex items-center justify-between gap-3 border-b border-violet/20 bg-background/80 px-3 py-2 font-mono text-[0.6rem] tracking-[0.16em] text-muted-foreground uppercase">
          <span>Illustration · toy propagation model</span>
          <span aria-hidden className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-px w-4 bg-violet" />A
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 border-t border-dashed border-signal" />B
            </span>
          </span>
        </p>
        <FloorMap layout={WIDE} mode={mode} probe={probe} onProbe={setProbe} label={label} className="hidden sm:block" />
        <FloorMap layout={TALL} mode={mode} probe={probe} onProbe={setProbe} label={label} className="sm:hidden" />
      </div>

      <div className="flex min-w-0 flex-col gap-6 lg:col-span-4">
        <div>
          <p className="label-mono text-[0.62rem]">Representation</p>
          <ModeToggle
            className="mt-3"
            label="Signal representation"
            value={mode}
            onChange={setMode}
            options={[
              { value: "raw", label: "Raw RSSI" },
              { value: "p2", label: "P² standardized" },
            ]}
          />
          <p aria-live="polite" className="mt-4 text-[0.95rem] leading-relaxed text-ink-soft">
            {mode === "raw" ? (
              <>
                Phone B reads every access point <em className="display text-lg text-signal">lower</em> by the same
                offset Δg, so its contours (dashed) shrink inside phone A&apos;s. The same spot looks like a different place.
              </>
            ) : (
              <>
                Standardizing each scan over its own active APs removes the shared offset. Both phones now produce the{" "}
                <em className="display text-lg text-violet">same</em> representation, and the contours coincide.
              </>
            )}
          </p>
        </div>

        <Readout mode={mode} probe={probe} />

        <div>
          <p className="label-mono text-[0.62rem]">Measure at</p>
          <div role="group" aria-label="Measurement spot" className="mt-3 flex flex-wrap gap-2">
            {SPOTS.map((s, i) => {
              const on = s === probe;
              return (
                <button
                  key={i}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setProbe(s)}
                  className={cn(
                    "min-h-10 rounded-full border px-4 font-mono text-[0.68rem] tracking-[0.12em] uppercase transition-colors",
                    on ? "border-violet/70 text-foreground" : "border-hairline text-muted-foreground hover:text-foreground",
                  )}
                >
                  Spot {String(i + 1).padStart(2, "0")}
                </button>
              );
            })}
          </div>
          <p className="mt-2 font-mono text-[0.65rem] text-muted-foreground">or tap anywhere on the plan.</p>
        </div>

        {scopeNote ? (
          <p className="border-l-2 border-violet/50 pl-4 text-sm leading-relaxed text-muted-foreground">
            {equationRef ? <span className="label-mono mb-1 block text-[0.6rem] text-violet">{equationRef}</span> : null}
            {scopeNote}
          </p>
        ) : null}
      </div>
    </div>
  );
}
