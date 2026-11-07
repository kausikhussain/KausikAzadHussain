"use client";

import { motion } from "motion/react";
import { RotateCcw } from "lucide-react";
import { EASE_OUT_EXPO } from "@/components/motion/reveal";
import { C, FONT, Label, NS, Place, VisualFrame, mix, useStage, type VisualProps } from "./shared";
import { useSequence, useVisualRuntime } from "./use-visual";

/*
 * RideFlow (Uber clone): geospatial dispatch as implemented.
 * The rider requests a ride; the server runs a 2dsphere $nearSphere query for
 * AVAILABLE drivers within 5 km, offers the ride to all of them over Socket.IO,
 * and the first driver to accept wins. Driver positions and movement are
 * simulated in the real app too.
 */

type Pt = readonly [number, number];

const RIDER: Pt = [64, 48];
const RADIUS = 30;
const DEST: Pt = [144, 28];

interface Driver {
  at: Pt;
  available: boolean;
  /** Streets to the pickup if this driver wins. */
  toPickup?: string;
}

const DRIVERS: readonly Driver[] = [
  { at: [44, 34], available: true, toPickup: "M44 34 L44 48 L64 48" },
  { at: [84, 60], available: true, toPickup: "M84 60 L84 48 L64 48" },
  { at: [76, 28], available: true, toPickup: "M76 28 L64 28 L64 48" },
  { at: [52, 68], available: false },
  { at: [104, 36], available: true },
  { at: [24, 68], available: true },
  { at: [110, 68], available: true },
];

const within = (d: Driver) => Math.hypot(d.at[0] - RIDER[0], d.at[1] - RIDER[1]) <= RADIUS;
const CANDIDATES = DRIVERS.map((d, i) => ({ d, i })).filter(({ d }) => d.available && within(d));
const WINNER_ORDER = [2, 0, 1];
const TRIP = `M${RIDER[0]} ${RIDER[1]} L104 48 L104 28 L${DEST[0]} ${DEST[1]}`;

const STEPS = [
  "Rider sends ride:request",
  "$nearSphere ≤ 5 km · available only",
  "Offer broadcast to every match",
  "First accept wins",
  "Route to pickup, then trip",
  "Route to pickup, then trip",
] as const;
const DURATIONS = [1100, 1400, 1500, 1300, 2800, 1100];
const STATIC_STEP = 4;

const LABEL =
  "Illustrative dispatch replay of RideFlow, with simulated drivers: a rider requests a ride, the server finds available drivers within a 5 kilometre radius using a MongoDB $nearSphere query, offers the ride to all of them at once, the first driver to accept wins, and the route to the pickup and destination is drawn. A busy driver inside the radius and drivers outside it are not offered the ride.";

export function RideDispatch({ accent, className, interactive = true, tag }: VisualProps) {
  const rt = useVisualRuntime(interactive);
  const seq = useSequence(DURATIONS, rt.playing);
  const step = rt.reduce ? STATIC_STEP : seq.step;
  const anim = !rt.reduce;
  const winner = WINNER_ORDER[(rt.reduce ? 0 : seq.loop) % WINNER_ORDER.length];
  const k = seq.loop;

  const svg = (
    <>
      {/* Street grid (bleeds past the stage). */}
      {Array.from({ length: 15 }, (_, i) => -56 + i * 20).map((x) => (
        <line key={`v${x}`} x1={x} x2={x} y1={-60} y2={160} strokeWidth={x === 64 || x === 104 ? 1.5 : 1} style={{ stroke: mix(C.fg, x === 64 || x === 104 ? 11 : 6) }} {...NS} />
      ))}
      {Array.from({ length: 11 }, (_, i) => -52 + i * 20).map((y) => (
        <line key={`h${y}`} x1={-80} x2={240} y1={y} y2={y} strokeWidth={y === 48 || y === 28 ? 1.5 : 1} style={{ stroke: mix(C.fg, y === 48 || y === 28 ? 11 : 6) }} {...NS} />
      ))}
      <path d="M-40 112 L210 -18" strokeWidth={1} style={{ stroke: mix(C.fg, 7) }} {...NS} />
      <rect x={88} y={72} width={12} height={12} rx={1} style={{ fill: mix(C.success, 8) }} />
      <rect x={28} y={12} width={12} height={12} rx={1} style={{ fill: mix(C.success, 6) }} />

      {/* 5 km radius */}
      {step >= 1 ? (
        <motion.circle
          key={`r-${k}`}
          cx={RIDER[0]}
          cy={RIDER[1]}
          strokeWidth={1}
          strokeDasharray="4 4"
          style={{ fill: mix(C.accent, 6), stroke: mix(C.accent, 65) }}
          initial={anim ? { r: 0, opacity: 0 } : false}
          animate={{ r: RADIUS, opacity: 1 }}
          transition={{ duration: 1.1, ease: EASE_OUT_EXPO }}
          {...NS}
        />
      ) : null}

      {/* Offers: rider → every candidate */}
      {step >= 2
        ? CANDIDATES.map(({ d, i }) => {
            const lost = step >= 3 && i !== winner;
            return (
              <g key={`o-${k}-${i}`} style={{ opacity: lost ? 0.18 : step >= 4 ? 0.35 : 1, transition: "opacity 600ms ease" }}>
                <motion.line
                  x1={RIDER[0]}
                  y1={RIDER[1]}
                  x2={d.at[0]}
                  y2={d.at[1]}
                  strokeWidth={0.35}
                  strokeDasharray="1 1.2"
                  style={{ stroke: C.accent }}
                  initial={anim ? { pathLength: 0 } : false}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
                />
                {anim && step === 2 ? (
                  <motion.circle
                    r={0.9}
                    style={{ fill: C.accent }}
                    initial={{ cx: RIDER[0], cy: RIDER[1], opacity: 0 }}
                    animate={{ cx: d.at[0], cy: d.at[1], opacity: [0, 1, 1, 0] }}
                    transition={{ duration: 0.9, delay: 0.2, ease: "easeOut", repeat: 1, repeatDelay: 0.1 }}
                  />
                ) : null}
              </g>
            );
          })
        : null}

      {/* Route: driver → pickup (solid), pickup → destination (dashed). */}
      {step >= 4 ? (
        <>
          <motion.path
            key={`p-${k}`}
            d={DRIVERS[winner].toPickup}
            strokeWidth={0.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ stroke: C.accent, filter: `drop-shadow(0 0 1px ${mix(C.accent, 60)})` }}
            initial={anim ? { pathLength: 0 } : false}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1, ease: EASE_OUT_EXPO }}
          />
          <motion.path
            key={`t-${k}`}
            d={TRIP}
            strokeWidth={0.45}
            strokeDasharray="1.6 1.2"
            strokeLinejoin="round"
            style={{ stroke: C.fg }}
            initial={anim ? { pathLength: 0 } : false}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.3, delay: anim ? 0.9 : 0, ease: EASE_OUT_EXPO }}
          />
        </>
      ) : null}

      {/* Drivers */}
      {DRIVERS.map((d, i) => {
        const inside = within(d);
        const candidate = d.available && inside && step >= 1;
        const won = i === winner && step >= 3;
        const fill = !d.available ? "transparent" : won ? C.accent : candidate ? C.fg : mix(C.fg, 35);
        return (
          <g key={i}>
            {won ? (
              <motion.circle
                key={`w-${k}`}
                cx={d.at[0]}
                cy={d.at[1]}
                strokeWidth={1.5}
                style={{ stroke: C.accent }}
                initial={anim ? { r: 1.8, opacity: 1 } : false}
                animate={{ r: 4.2, opacity: 0.9 }}
                transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
                {...NS}
              />
            ) : null}
            <circle
              cx={d.at[0]}
              cy={d.at[1]}
              r={1.7}
              strokeWidth={1.25}
              style={{
                fill,
                stroke: !d.available ? mix(C.fg, 45) : candidate ? C.fg : mix(C.fg, 30),
                transition: "fill 500ms ease, stroke 500ms ease",
              }}
              {...NS}
            />
          </g>
        );
      })}

      {/* Rider pin + request pulse */}
      {step === 0 && anim ? (
        <motion.circle
          key={`q-${k}`}
          cx={RIDER[0]}
          cy={RIDER[1]}
          strokeWidth={1.25}
          style={{ stroke: C.accent }}
          initial={{ r: 2, opacity: 0.9 }}
          animate={{ r: 9, opacity: 0 }}
          transition={{ duration: 1, ease: "easeOut" }}
          {...NS}
        />
      ) : null}
      <path
        d={`M${RIDER[0]} ${RIDER[1]} l-2.2 -3.6 a2.6 2.6 0 1 1 4.4 0 z`}
        style={{ fill: C.accent }}
      />
      <circle cx={RIDER[0]} cy={RIDER[1] - 5} r={0.95} style={{ fill: C.bg }} />

      {/* Destination */}
      <rect x={DEST[0] - 1.6} y={DEST[1] - 1.6} width={3.2} height={3.2} rx={0.4} style={{ fill: C.fg }} />
    </>
  );

  const overlay = (
    <>
      <Label x={RIDER[0]} y={RIDER[1] - RADIUS - 1.4} anchor="middle" baseline="bottom" size="xs" color={step >= 1 ? C.accent : C.muted}>
        5 km · $nearSphere
      </Label>
      <Label x={RIDER[0] + 2.4} y={RIDER[1] + 2.6} size="xs" color={C.fg}>
        Rider
      </Label>
      <Label x={DEST[0]} y={DEST[1] - 3} anchor="middle" baseline="bottom" size="xs" color={C.fg} minor>
        Destination
      </Label>
      <Label x={DRIVERS[3].at[0] + 2.6} y={DRIVERS[3].at[1] + 0.2} size="xs" minor>
        Busy
      </Label>
      {step >= 3 ? (
        <Label
          x={DRIVERS[winner].at[0]}
          y={DRIVERS[winner].at[1] - 5}
          anchor="middle"
          baseline="bottom"
          size="xs"
          color={C.accent}
          className="rounded-sm px-[0.4em] py-[0.25em]"
          style={{ background: mix(C.bg, 80) }}
        >
          Accepted first
        </Label>
      ) : null}

      {/* Right column: step caption + legend */}
      <Label x={126} y={40} size="xs" color={C.muted}>
        Step {Math.min(step, 4) + 1} / 5
      </Label>
      <Label x={126} y={43} baseline="top" size="sm" color={C.fg} mono={false} width={30}>
        {STEPS[step]}
      </Label>
      <Legend />

      {rt.interactive ? (
        <Place x={126} y={73} w={30} h={8} decorative={false}>
          <button
            type="button"
            onClick={seq.restart}
            className="flex h-full w-full cursor-pointer items-center justify-center gap-[0.5em] rounded-full border font-mono uppercase tracking-[0.14em] transition-colors hover:bg-foreground/[0.06]"
            style={{ fontSize: FONT.xs, borderColor: mix(C.fg, 25), color: C.fg, background: mix(C.bg, 60) }}
          >
            <RotateCcw aria-hidden className="size-[1.1em]" />
            Replay dispatch
          </button>
        </Place>
      ) : null}
    </>
  );

  return (
    <VisualFrame
      rootRef={rt.rootRef}
      svgRef={rt.svgRef}
      interactive={rt.interactive}
      label={rt.interactive ? `${LABEL} Use the replay button to run the dispatch again.` : LABEL}
      accent={accent}
      className={className}
      tag={tag}
      chips={["Simulated drivers"]}
      svg={svg}
      overlay={overlay}
    />
  );
}

function Legend() {
  const s = useStage();
  const rows = [
    { label: "Available", dot: { background: C.fg } },
    { label: "Busy", dot: { border: `1px solid ${mix(C.fg, 45)}` } },
    { label: "Accepted", dot: { background: C.accent } },
  ];
  return (
    <ul
      aria-hidden
      className="absolute space-y-[0.45em] font-mono uppercase tracking-[0.14em] @max-[26rem]:hidden"
      style={{ left: s.left(126), top: s.top(56), fontSize: FONT.xs, color: C.muted }}
    >
      {rows.map((r) => (
        <li key={r.label} className="flex items-center gap-[0.6em]">
          <span className="inline-block size-[0.75em] rounded-full" style={r.dot} />
          {r.label}
        </li>
      ))}
    </ul>
  );
}
