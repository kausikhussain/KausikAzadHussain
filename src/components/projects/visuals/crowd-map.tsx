"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { EASE_OUT_EXPO } from "@/components/motion/reveal";
import { C, Hotspot, Label, NS, Place, VisualFrame, mix, mulberry32, type VisualProps } from "./shared";
import { useSequence, useVisualRuntime } from "./use-visual";

/*
 * CrowdShield — stylised venue map on SIMULATED telemetry.
 * Mirrors the real engines: a weighted risk score mapped to five tiers, a
 * +5/+10/+15 min forecast whose early-warning rule fires while a zone is still
 * below HIGH, and a risk-weighted Dijkstra route that bends around the hot zone
 * (Gate 4 → Exit E-3 via the north corridor, as in the backend test script).
 * No numbers are shown: tiers and factors are qualitative.
 */

type ZoneId = "gate4" | "north" | "approach" | "ramghat" | "eastghat" | "exit" | "pontoon";
type Pt = readonly [number, number];

interface Zone {
  id: ZoneId;
  name: string;
  pts: readonly Pt[];
  cx: number;
  cy: number;
}

const ZONES: readonly Zone[] = [
  { id: "gate4", name: "Gate 4", pts: [[6, 26], [26, 24], [27, 42], [8, 44]], cx: 16.5, cy: 34 },
  { id: "north", name: "North corridor", pts: [[30, 11], [98, 9], [100, 21], [32, 23]], cx: 65, cy: 16 },
  { id: "approach", name: "Main approach", pts: [[32, 33], [54, 31], [56, 53], [34, 55]], cx: 44, cy: 43 },
  { id: "ramghat", name: "Ram Ghat", pts: [[50, 58], [84, 56], [86, 73], [49, 75]], cx: 67.5, cy: 65.5 },
  { id: "eastghat", name: "East ghat", pts: [[90, 50], [114, 48], [116, 66], [92, 68]], cx: 103, cy: 58 },
  { id: "exit", name: "Exit E-3", pts: [[104, 25], [118, 23], [119, 40], [105, 41]], cx: 111.5, cy: 32 },
  { id: "pontoon", name: "Pontoon bridge", pts: [[69, 76], [75, 76], [77, 97], [71, 97]], cx: 73, cy: 84 },
];

const TIERS = [
  { name: "Low", color: C.success },
  { name: "Guarded", color: `color-mix(in oklab, ${C.success} 50%, ${C.warning})` },
  { name: "Elevated", color: C.warning },
  { name: "High", color: `color-mix(in oklab, ${C.warning} 40%, ${C.danger})` },
  { name: "Critical", color: C.danger },
] as const;

/** Qualitative contributing factors per tier (the engine's top factors, without fake values). */
const FACTORS = [
  ["Density low", "Pressure low", "Flow steady"],
  ["Density moderate", "Pressure low", "Flow steady"],
  ["Density high", "Pressure building", "Turbulence moderate"],
  ["Density very high", "Pressure high", "Turbulence rising"],
  ["Density extreme", "Pressure very high", "Flow reversal"],
] as const;

/** Dots shown per zone at each tier: a visual proxy for density. */
const DOTS_PER_TIER = [3, 6, 10, 15, 20];

const RIVER = "M-60 92 C -10 84, 30 92, 73 86 S 140 78, 220 84";
const NODES: readonly Pt[] = [
  [16.5, 34], [44, 43], [67.5, 65.5], [103, 58], [111.5, 32], [30, 17], [100, 15], [73, 84], [48, 22],
];
const WALKWAYS = [
  "M16.5 34 L44 43", "M44 43 L67.5 65.5", "M67.5 65.5 L103 58", "M103 58 L111.5 32", "M16.5 34 L30 17",
  "M30 17 L100 15", "M100 15 L111.5 32", "M67.5 65.5 L73 84", "M44 43 L48 22",
];
const ROUTE_DIRECT = "M16.5 34 L44 43 L67.5 65.5 L103 58 L111.5 32";
const ROUTE_SAFE = "M16.5 34 L30 17 L100 15 L111.5 32";
const FLOWS = [
  { d: "M8 38 L44 43 L67.5 65.5", n: 6, dur: 7 },
  { d: "M30 17 L100 15 L111.5 32", n: 5, dur: 8.5 },
  { d: "M67.5 65.5 L103 58 L111.5 32", n: 4, dur: 7.5 },
  { d: "M73 78 L73 96", n: 2, dur: 5 },
];

interface Frame {
  tiers: Record<ZoneId, number>;
  rerouted: boolean;
  /** Early warning: below HIGH now, projected HIGH within 10–15 min. */
  warning: boolean;
  /** Illustrative risk curve for Ram Ghat at now, +5, +10, +15 (0–1, unlabeled). */
  forecast: readonly [number, number, number, number];
  caption: string;
}

const BASE: Record<ZoneId, number> = { gate4: 0, north: 0, approach: 1, ramghat: 1, eastghat: 0, exit: 0, pontoon: 1 };
const FRAMES: readonly Frame[] = [
  { tiers: BASE, rerouted: false, warning: false, forecast: [0.3, 0.31, 0.32, 0.32], caption: "Baseline: every zone calm" },
  {
    tiers: { ...BASE, ramghat: 2 },
    rerouted: false,
    warning: false,
    forecast: [0.47, 0.55, 0.62, 0.66],
    caption: "Surge building at Ram Ghat",
  },
  {
    tiers: { ...BASE, ramghat: 2, approach: 2 },
    rerouted: true,
    warning: true,
    forecast: [0.55, 0.66, 0.75, 0.8],
    caption: "Early warning: projected HIGH within 10 min; route re-weighted",
  },
  {
    tiers: { ...BASE, ramghat: 3, approach: 2, pontoon: 2 },
    rerouted: true,
    warning: false,
    forecast: [0.7, 0.77, 0.82, 0.84],
    caption: "Ram Ghat HIGH: operators alerted",
  },
  {
    tiers: { ...BASE, ramghat: 4, approach: 2, pontoon: 2, eastghat: 1 },
    rerouted: true,
    warning: false,
    forecast: [0.84, 0.85, 0.85, 0.85],
    caption: "Critical: crowd held at Gate 4",
  },
];
const DURATIONS = [2400, 2600, 3800, 2600, 2600];
/** The most explanatory frame, used for reduced motion. */
const STATIC_FRAME = 2;

/* Forecast chart geometry (stage units). */
const CHART = { x0: 127, x1: 153, yTop: 22, yBottom: 41 };
const HIGH = 0.65;
const chartX = (i: number) => CHART.x0 + ((CHART.x1 - CHART.x0) / 3) * i;
const chartY = (r: number) => CHART.yBottom - r * (CHART.yBottom - CHART.yTop);
const forecastPath = (f: Frame["forecast"]) =>
  f.map((r, i) => `${i === 0 ? "M" : "L"}${chartX(i).toFixed(2)} ${chartY(r).toFixed(2)}`).join(" ");

function inside(pts: readonly Pt[], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

function bbox(pts: readonly Pt[]) {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/** Deterministic scatter of 20 "people" per zone. */
const DOTS: Record<ZoneId, Pt[]> = Object.fromEntries(
  ZONES.map((z, zi) => {
    const rand = mulberry32(911 + zi * 37);
    const b = bbox(z.pts);
    const out: Pt[] = [];
    for (let tries = 0; out.length < 20 && tries < 600; tries++) {
      const x = b.x + 1.2 + rand() * (b.w - 2.4);
      const y = b.y + 1.2 + rand() * (b.h - 2.4);
      if (inside(z.pts, x, y)) out.push([+x.toFixed(2), +y.toFixed(2)]);
    }
    return [z.id, out];
  }),
) as Record<ZoneId, Pt[]>;

const TRANSITION_COLORS = { transition: "fill 900ms ease, stroke 900ms ease, opacity 700ms ease" };

const LABEL =
  "Illustrative animation of CrowdShield on simulated telemetry: venue zones along a river shift risk tier from low to critical as a surge builds at Ram Ghat. The +5, +10 and +15 minute forecast raises an early warning while the zone is still below high, and the risk-weighted safest route from Gate 4 to Exit E-3 bends through the north corridor.";

export function CrowdMap({ accent, className, interactive = true, tag }: VisualProps) {
  const rt = useVisualRuntime(interactive);
  const [hovered, setHovered] = useState<ZoneId | null>(null);
  const active = rt.interactive ? hovered : null;
  const seq = useSequence(DURATIONS, rt.playing && active === null);
  const frame = FRAMES[rt.reduce ? STATIC_FRAME : seq.step];
  const anim = !rt.reduce;
  const ram = frame.tiers.ramghat;
  const alert = ram >= 3;

  const svg = (
    <>
      {/* River (bleeds past the stage) with a slow current. */}
      <path d={RIVER} strokeWidth={13} strokeLinecap="round" style={{ stroke: mix(C.signal, 9) }} />
      <path d={RIVER} strokeWidth={1} strokeDasharray="2 7" style={{ stroke: mix(C.signal, 40) }} {...NS}>
        {anim ? <animate attributeName="stroke-dashoffset" from="0" to="-18" dur="2.6s" repeatCount="indefinite" /> : null}
      </path>

      {/* Walkway graph. */}
      {WALKWAYS.map((d) => (
        <path key={d} d={d} strokeWidth={1} strokeDasharray="2 3" style={{ stroke: mix(C.fg, 18) }} {...NS} />
      ))}

      {/* Zones coloured by tier, with density dots. */}
      {ZONES.map((z) => {
        const t = frame.tiers[z.id];
        const col = TIERS[t].color;
        const focus = active === z.id;
        return (
          <g key={z.id}>
            <polygon
              points={z.pts.map((p) => p.join(",")).join(" ")}
              strokeWidth={focus || (z.id === "ramghat" && alert) ? 1.75 : 1}
              strokeLinejoin="round"
              style={{ fill: mix(col, focus ? 30 : 17), stroke: mix(col, focus ? 100 : 70), ...TRANSITION_COLORS }}
              {...NS}
            />
            {DOTS[z.id].map(([x, y], i) => (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={0.5}
                style={{ fill: mix(C.fg, 70), opacity: i < DOTS_PER_TIER[t] ? 0.85 : 0, ...TRANSITION_COLORS }}
              />
            ))}
          </g>
        );
      })}

      {/* Graph nodes. */}
      {NODES.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={0.9} style={{ fill: C.bg, stroke: mix(C.fg, 45) }} strokeWidth={1} {...NS} />
      ))}

      {/* Crowd-flow particles (SMIL; paused off screen). */}
      {anim
        ? FLOWS.flatMap((f) =>
            Array.from({ length: f.n }, (_, i) => (
              <circle key={`${f.d}-${i}`} r={0.55} style={{ fill: C.fg, opacity: 0.75 }}>
                <animateMotion
                  path={f.d}
                  dur={`${f.dur}s`}
                  begin={`-${((f.dur * i) / f.n).toFixed(2)}s`}
                  repeatCount="indefinite"
                />
              </circle>
            )),
          )
        : null}

      {/* Previous route ghost + active safest route. */}
      <path
        d={frame.rerouted ? ROUTE_DIRECT : ROUTE_SAFE}
        strokeWidth={1}
        strokeDasharray="1 4"
        strokeLinecap="round"
        style={{ stroke: mix(C.signal, 35) }}
        {...NS}
      />
      <motion.path
        key={frame.rerouted ? "safe" : "direct"}
        d={frame.rerouted ? ROUTE_SAFE : ROUTE_DIRECT}
        strokeWidth={0.42}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ stroke: C.signal, filter: `drop-shadow(0 0 1.2px ${mix(C.signal, 70)})` }}
        initial={anim ? { pathLength: 0 } : false}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.4, ease: EASE_OUT_EXPO }}
      />
      <circle cx={111.5} cy={32} r={1.3} style={{ fill: C.signal }} />
      <circle cx={16.5} cy={34} r={1.1} style={{ fill: C.bg, stroke: C.signal }} strokeWidth={1.25} {...NS} />

      {/* Early-warning pulse / alert ring on Ram Ghat. */}
      {frame.warning ? (
        <g>
          <circle cx={67.5} cy={65.5} r={13} strokeWidth={1} strokeDasharray="3 3" style={{ stroke: C.warning }} {...NS} />
          {anim ? (
            <circle cx={67.5} cy={65.5} r={10} strokeWidth={1.25} style={{ stroke: C.warning }} {...NS}>
              <animate attributeName="r" values="10;24" dur="1.8s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.9;0" dur="1.8s" repeatCount="indefinite" />
            </circle>
          ) : null}
        </g>
      ) : null}
      {alert ? (
        <circle cx={67.5} cy={65.5} r={13} strokeWidth={1.5} style={{ stroke: TIERS[ram].color, ...TRANSITION_COLORS }} {...NS} />
      ) : null}

      {/* Forecast panel. */}
      <rect x={122} y={13} width={35} height={36} rx={1.6} strokeWidth={1} style={{ fill: mix(C.bg, 70), stroke: C.line }} {...NS} />
      {[0, 1, 2, 3].map((i) => (
        <line key={i} x1={chartX(i)} x2={chartX(i)} y1={CHART.yTop} y2={CHART.yBottom} strokeWidth={1} style={{ stroke: C.line }} {...NS} />
      ))}
      <line
        x1={CHART.x0 - 1}
        x2={CHART.x1 + 1}
        y1={chartY(HIGH)}
        y2={chartY(HIGH)}
        strokeWidth={1}
        strokeDasharray="3 3"
        style={{ stroke: mix(TIERS[3].color, 80) }}
        {...NS}
      />
      <motion.path
        d={forecastPath(frame.forecast)}
        initial={false}
        animate={{ d: forecastPath(frame.forecast) }}
        transition={{ duration: anim ? 1.1 : 0, ease: EASE_OUT_EXPO }}
        strokeWidth={1.5}
        strokeLinejoin="round"
        style={{ stroke: C.accent }}
        {...NS}
      />
      {frame.forecast.map((r, i) => (
        <motion.circle
          key={i}
          cx={chartX(i)}
          initial={false}
          animate={{ cy: chartY(r) }}
          transition={{ duration: anim ? 1.1 : 0, ease: EASE_OUT_EXPO }}
          r={0.9}
          style={{ fill: r >= HIGH ? TIERS[3].color : C.accent, ...TRANSITION_COLORS }}
        />
      ))}

      {/* Risk-tier legend + route key. */}
      {TIERS.map((t, i) => (
        <rect key={t.name} x={124 + i * 6.4} y={62} width={5.8} height={2.2} rx={0.6} style={{ fill: t.color }} />
      ))}
      <line x1={124} x2={130} y1={75} y2={75} strokeWidth={0.42} strokeLinecap="round" style={{ stroke: C.signal }} />
    </>
  );

  const tipZone = active ? ZONES.find((z) => z.id === active) : undefined;

  const overlay = (
    <>
      {/* Zone names. */}
      {ZONES.map((z) => (
        <Label
          key={z.id}
          x={z.cx}
          y={z.id === "ramghat" ? z.cy + 3.6 : z.cy}
          anchor="middle"
          size={z.id === "ramghat" ? "sm" : "xs"}
          color={z.id === "ramghat" ? C.fg : C.muted}
          minor={z.id !== "ramghat" && z.id !== "gate4" && z.id !== "exit"}
        >
          {z.name}
        </Label>
      ))}
      <Label x={14} y={88} size="xs" minor color={mix(C.signal, 80)}>
        River
      </Label>

      {frame.warning ? (
        <Label x={67.5} y={50.5} anchor="middle" baseline="bottom" size="xs" color={C.warning} className="rounded-sm px-[0.5em] py-[0.3em]" style={{ background: mix(C.bg, 75) }}>
          Early warning
        </Label>
      ) : alert ? (
        <Label x={67.5} y={50.5} anchor="middle" baseline="bottom" size="xs" color={TIERS[ram].color} className="rounded-sm px-[0.5em] py-[0.3em]" style={{ background: mix(C.bg, 75) }}>
          Alert · {TIERS[ram].name}
        </Label>
      ) : null}

      {/* Forecast panel text. */}
      <Label x={124.2} y={16.6} size="xs" color={C.fg}>
        Ram Ghat · forecast
      </Label>
      {["Now", "+5", "+10", "+15"].map((t, i) => (
        <Label key={t} x={chartX(i)} y={44.6} anchor="middle" size="xs">
          {t}
        </Label>
      ))}
      <Label x={CHART.x1 + 1} y={chartY(HIGH) - 0.6} anchor="end" baseline="bottom" size="xs" color={TIERS[3].color} minor>
        High
      </Label>
      <Label x={122} y={52} baseline="top" size="xs" color={C.soft} width={35} minor mono={false}>
        {frame.caption}
      </Label>

      <Label x={124} y={59.6} size="xs" color={C.fg}>
        Risk tier
      </Label>
      <Label x={124} y={67.6} size="xs" minor>
        Low
      </Label>
      <Label x={155.4} y={67.6} anchor="end" size="xs" minor>
        Critical
      </Label>
      <Label x={131.5} y={75} size="xs" minor>
        Safest route
      </Label>

      {/* Interactive zones: hover / focus for contributing factors. */}
      {rt.interactive
        ? ZONES.map((z) => {
            const b = bbox(z.pts);
            const t = frame.tiers[z.id];
            return (
              <Hotspot
                key={z.id}
                x={b.x}
                y={b.y}
                w={b.w}
                h={b.h}
                label={`${z.name}: ${TIERS[t].name} risk on simulated data. Contributing factors: ${FACTORS[t].join(", ").toLowerCase()}.`}
                onHover={(on) => setHovered((cur) => (on ? z.id : cur === z.id ? null : cur))}
              />
            );
          })
        : null}

      {tipZone ? <ZoneTip zone={tipZone} tier={frame.tiers[tipZone.id]} /> : null}
    </>
  );

  return (
    <VisualFrame
      rootRef={rt.rootRef}
      svgRef={rt.svgRef}
      interactive={rt.interactive}
      label={rt.interactive ? `${LABEL} Select a zone to see its contributing factors.` : LABEL}
      accent={accent}
      className={className}
      tag={tag}
      chips={["Simulated telemetry"]}
      svg={svg}
      overlay={overlay}
    />
  );
}

function ZoneTip({ zone, tier }: { zone: Zone; tier: number }) {
  const b = bbox(zone.pts);
  const below = zone.cy < 36;
  const col = TIERS[tier].color;
  return (
    <Place
      x={zone.cx}
      y={below ? b.y + b.h + 1.5 : b.y - 1.5}
      w={0}
      h={0}
      className="z-10 overflow-visible"
    >
      <div
        className="absolute left-0 w-max min-w-[11em] max-w-[16em] rounded-lg border px-[0.9em] py-[0.75em] shadow-lg backdrop-blur-md"
        style={{
          transform: `translate(-50%, ${below ? "0" : "-100%"})`,
          background: mix(C.bg, 88),
          borderColor: mix(col, 45),
          fontSize: "max(9px, calc(5.5px + 0.62 * var(--su)))",
        }}
      >
        <p className="flex items-center justify-between gap-3 font-mono uppercase tracking-[0.14em]" style={{ fontSize: "0.82em" }}>
          <span style={{ color: C.fg }}>{zone.name}</span>
          <span style={{ color: col }}>{TIERS[tier].name}</span>
        </p>
        <ul className="mt-[0.6em] space-y-[0.3em]" style={{ color: C.soft }}>
          {FACTORS[tier].map((f) => (
            <li key={f} className="flex items-center gap-[0.5em]">
              <span className="inline-block size-[0.4em] rounded-full" style={{ background: col }} />
              {f}
            </li>
          ))}
        </ul>
        <p className="mt-[0.6em] font-mono uppercase tracking-[0.14em]" style={{ fontSize: "0.72em", color: C.muted }}>
          Top factors · simulated data
        </p>
      </div>
    </Place>
  );
}
