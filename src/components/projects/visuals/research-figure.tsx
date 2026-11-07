"use client";

import { Fragment } from "react";
import { C, Label, NS, VisualFrame, mix, type VisualProps } from "./shared";
import { useVisualRuntime } from "./use-visual";

/*
 * DI-UGMT: an illustrative schematic of the manuscript's method, not a figure
 * from it and not data.
 *   A  Wi-Fi APs over a floor plan; two devices with different gain offsets
 *      scan the same spot.
 *   B  P² active-AP standardisation removes the additive offset (Theorem 1 scope:
 *      x′ = x + Δg on active APs ⇒ identical standardised vectors).
 *   C  Student (on RF-perturbed input) and MC-dropout teacher (EMA copy); the
 *      reliability gate g = overlap × uncertainty weights each pseudo-target:
 *      trusted ones reach the consistency loss, unreliable ones are down-weighted.
 * Continuous loops are SMIL (paused off screen); reduced motion shows a still.
 */

type O = { x: number; y: number };

interface Layout {
  w: number;
  h: number;
  A: O;
  B: O;
  C: O;
  /** B output → student / teacher inputs, in stage units. */
  feed: [string, string];
}

const A_SIZE = { w: 48, h: 68 };
const B_SIZE = { w: 26, h: 68 };

const WIDE: Layout = {
  w: 160,
  h: 100,
  A: { x: 5, y: 16 },
  B: { x: 60, y: 16 },
  C: { x: 94, y: 16 },
  feed: ["M86 74 H90 V30 H98.8", "M86 74 H90 V68 H98.8"],
};

const TALL: Layout = {
  w: 88,
  h: 190,
  A: { x: 4, y: 23 },
  B: { x: 57, y: 23 },
  C: { x: 14, y: 99 },
  feed: ["M83 81 H86 V95 H10 V113 H18.8", "M83 81 H86 V95 H10 V151 H18.8"],
};

/* ---- Group A: floor plan ---- */
const APS: readonly O[] = [
  { x: 6, y: 6 },
  { x: 42, y: 10 },
  { x: 8, y: 60 },
];
const SPOT: O = { x: 34, y: 38 };
const DEV_A: O = { x: 31, y: 47 };
const DEV_B: O = { x: 38, y: 47 };
const WALLS = ["M0 26 H18", "M24 26 H48", "M28 26 V40", "M28 50 V68", "M0 46 H12"];

/* ---- Group B: bars ---- */
const BARS_A = [7, 10, 4, 8.5, 5, 9];
const GAIN = 3;
const BARS_OUT = [5.5, 9.5, 2.5, 8, 3.5, 8.5];
const barX = (k: number) => 2.2 + k * 3.8;

/* ---- Group C: networks ---- */
const NET_X = [6, 15, 24] as const;
const netLayers = (cy: number) => [
  [cy - 5, cy, cy + 5],
  [cy - 6.5, cy - 2.2, cy + 2.2, cy + 6.5],
  [cy - 5, cy, cy + 5],
];
const STUDENT_Y = 14;
const TEACHER_Y = 52;
const GATE: O = { x: 43, y: 52 };
const LOSS: O = { x: 54, y: 33 };
const TRUSTED_PATH = `M24 52 L${GATE.x} 52 L${LOSS.x} 52 L${LOSS.x} ${LOSS.y + 3.4}`;
const WEAK_PATH = `M24 52 L${GATE.x - 2.6} 52`;

const LABEL =
  "Illustrative schematic of the DI-UGMT method, not data and not a figure from the manuscript: Wi-Fi access points over a floor plan, and two devices with different gain offsets scanning the same location. A per-scan P² standardisation makes both scans identical under an additive offset. A student network learns from RF-perturbed scans while a Monte Carlo dropout teacher, updated as an exponential moving average of the student, produces pseudo-targets; a reliability gate combining access-point overlap and teacher uncertainty lets trusted targets reach the consistency loss and down-weights unreliable ones.";

export function ResearchFigure({ accent, className, interactive = true, tag }: VisualProps) {
  // A schematic with no controls: always a single labelled image.
  const rt = useVisualRuntime(interactive, 1.0);
  const L = rt.tall ? TALL : WIDE;
  const anim = !rt.reduce;

  const svg = (
    <>
      <FloorPlanSvg o={L.A} anim={anim} />
      {/* A → B: scans become vectors */}
      <path
        d={`M${L.A.x + A_SIZE.w + 0.8} ${L.A.y + 20} L${L.B.x - 0.8} ${L.A.y + 20}`}
        strokeWidth={1}
        strokeDasharray="2 3"
        style={{ stroke: mix(C.fg, 30) }}
        {...NS}
      />
      <Arrowhead x={L.B.x - 0.8} y={L.A.y + 20} />
      <StandardizeSvg o={L.B} />
      {L.feed.map((d) => (
        <path key={d} d={d} strokeWidth={1} strokeLinejoin="round" style={{ stroke: mix(C.fg, 28) }} {...NS} />
      ))}
      <NetworksSvg o={L.C} anim={anim} />
    </>
  );

  const overlay = (
    <>
      <FloorPlanLabels o={L.A} />
      <StandardizeLabels o={L.B} />
      <NetworkLabels o={L.C} />
    </>
  );

  return (
    <VisualFrame
      rootRef={rt.rootRef}
      svgRef={rt.svgRef}
      interactive={false}
      label={LABEL}
      accent={accent}
      className={className}
      tag={tag}
      chips={["Schematic"]}
      width={L.w}
      height={L.h}
      svg={svg}
      overlay={overlay}
    />
  );
}

function Arrowhead({ x, y, dir = "right", color = mix(C.fg, 40) }: { x: number; y: number; dir?: "right" | "down"; color?: string }) {
  const d = dir === "right" ? `M${x - 1.4} ${y - 1.1} L${x} ${y} L${x - 1.4} ${y + 1.1}` : `M${x - 1.1} ${y - 1.4} L${x} ${y} L${x + 1.1} ${y - 1.4}`;
  return <path d={d} strokeWidth={1} strokeLinejoin="round" style={{ stroke: color }} {...NS} />;
}

/* -------------------------------- Group A -------------------------------- */

function FloorPlanSvg({ o, anim }: { o: O; anim: boolean }) {
  const dots: O[] = [];
  for (let x = 3; x < A_SIZE.w; x += 6) for (let y = 3; y < A_SIZE.h; y += 6) dots.push({ x, y });
  return (
    <g transform={`translate(${o.x} ${o.y})`}>
      <rect width={A_SIZE.w} height={A_SIZE.h} rx={1.2} strokeWidth={1} style={{ fill: mix(C.bg, 45), stroke: mix(C.fg, 26) }} {...NS} />
      {WALLS.map((d) => (
        <path key={d} d={d} strokeWidth={1.5} style={{ stroke: mix(C.fg, 30) }} {...NS} />
      ))}
      {dots.map((p) => (
        <circle key={`${p.x}-${p.y}`} cx={p.x} cy={p.y} r={0.28} style={{ fill: mix(C.fg, 28) }} />
      ))}

      {/* Access points with RSSI rings. */}
      {APS.map((ap, i) => (
        <g key={i}>
          {[4, 8, 12].map((r) => (
            <circle key={r} cx={ap.x} cy={ap.y} r={r} strokeWidth={1} style={{ stroke: mix(C.signal, 14 - r * 0.6) }} {...NS} />
          ))}
          {anim
            ? [0, 1].map((k) => (
                <circle key={`p${k}`} cx={ap.x} cy={ap.y} r={1} strokeWidth={1} style={{ stroke: C.signal }} {...NS}>
                  <animate attributeName="r" values="1.5;16" dur="2.8s" begin={`${(i * 0.7 + k * 1.4).toFixed(1)}s`} repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.7;0" dur="2.8s" begin={`${(i * 0.7 + k * 1.4).toFixed(1)}s`} repeatCount="indefinite" />
                </circle>
              ))
            : null}
          <rect x={ap.x - 1.4} y={ap.y - 1.4} width={2.8} height={2.8} rx={0.5} style={{ fill: C.signal }} />
          {/* Measurement ray to the spot. */}
          <line x1={ap.x} y1={ap.y} x2={SPOT.x} y2={SPOT.y} strokeWidth={1} strokeDasharray="1 3" style={{ stroke: mix(C.signal, 45) }} {...NS} />
        </g>
      ))}

      {/* Location + two devices. */}
      <path d={`M${SPOT.x - 2.4} ${SPOT.y} H${SPOT.x + 2.4} M${SPOT.x} ${SPOT.y - 2.4} V${SPOT.y + 2.4}`} strokeWidth={1} style={{ stroke: C.fg }} {...NS} />
      <circle cx={SPOT.x} cy={SPOT.y} r={1.3} strokeWidth={1} style={{ stroke: C.fg }} {...NS} />
      {[
        { d: DEV_A, col: C.accent },
        { d: DEV_B, col: C.signal },
      ].map(({ d, col }, i) => (
        <g key={i}>
          <line x1={SPOT.x} y1={SPOT.y + 1.3} x2={d.x} y2={d.y - 2.8} strokeWidth={1} style={{ stroke: mix(col, 50) }} {...NS} />
          <rect x={d.x - 1.7} y={d.y - 2.8} width={3.4} height={5.6} rx={0.7} strokeWidth={1.25} style={{ fill: mix(col, 18), stroke: col }} {...NS} />
          {anim ? (
            <rect x={d.x - 1.7} y={d.y - 2.8} width={3.4} height={5.6} rx={0.7} style={{ fill: col }}>
              <animate attributeName="opacity" values="0;0.55;0" dur="2.8s" begin={`${i * 0.35}s`} repeatCount="indefinite" />
            </rect>
          ) : null}
        </g>
      ))}
    </g>
  );
}

function FloorPlanLabels({ o }: { o: O }) {
  return (
    <>
      <Label x={o.x} y={o.y - 3.2} size="xs" color={C.fg}>
        RSSI · one spot, two devices
      </Label>
      {APS.map((ap, i) => (
        <Label key={i} x={o.x + ap.x + 2.4} y={o.y + ap.y + (i === 2 ? -2.6 : 2.6)} size="xs" minor>
          AP{i + 1}
        </Label>
      ))}
      <Label x={o.x + DEV_A.x} y={o.y + DEV_A.y + 4.6} anchor="middle" size="xs" color={C.accent}>
        A
      </Label>
      <Label x={o.x + DEV_B.x} y={o.y + DEV_B.y + 4.6} anchor="middle" size="xs" color={C.signal}>
        B
      </Label>
      <Label x={o.x + 46} y={o.y + 62.5} anchor="end" size="xs" minor width={18} className="text-right">
        Gain offset Δg
      </Label>
    </>
  );
}

/* -------------------------------- Group B -------------------------------- */

function Bars({ base, heights, color, dashed }: { base: number; heights: number[]; color: string; dashed?: boolean }) {
  return (
    <>
      {heights.map((h, k) => (
        <rect
          key={k}
          x={barX(k)}
          y={base - h}
          width={2.4}
          height={h}
          rx={0.3}
          strokeWidth={1}
          strokeDasharray={dashed ? "2 2" : undefined}
          style={dashed ? { stroke: color } : { fill: mix(color, 70) }}
          {...(dashed ? NS : {})}
        />
      ))}
    </>
  );
}

function StandardizeSvg({ o }: { o: O }) {
  return (
    <g transform={`translate(${o.x} ${o.y})`}>
      <line x1={0} x2={B_SIZE.w} y1={14} y2={14} strokeWidth={1} style={{ stroke: C.line }} {...NS} />
      <Bars base={14} heights={BARS_A} color={C.accent} />
      <line x1={0} x2={B_SIZE.w} y1={31} y2={31} strokeWidth={1} style={{ stroke: C.line }} {...NS} />
      <Bars base={31} heights={BARS_A.map((h) => h + GAIN)} color={C.signal} />
      {/* Δg bracket on the last bar */}
      <path d={`M${B_SIZE.w + 0.6} ${31 - 9 - GAIN} h0.8 v${GAIN} h-0.8`} strokeWidth={1} style={{ stroke: C.signal }} {...NS} />

      <line x1={13} x2={13} y1={33} y2={37.4} strokeWidth={1} style={{ stroke: mix(C.fg, 40) }} {...NS} />
      <Arrowhead x={13} y={37.6} dir="down" />
      <rect x={0} y={38} width={B_SIZE.w} height={8} rx={1.4} strokeWidth={1.25} style={{ fill: mix(C.accent, 10), stroke: mix(C.accent, 60) }} {...NS} />
      <line x1={13} x2={13} y1={46} y2={50.4} strokeWidth={1} style={{ stroke: mix(C.fg, 40) }} {...NS} />
      <Arrowhead x={13} y={50.6} dir="down" />

      <line x1={0} x2={B_SIZE.w} y1={64} y2={64} strokeWidth={1} style={{ stroke: C.line }} {...NS} />
      <Bars base={64} heights={BARS_OUT} color={C.accent} />
      <Bars base={64} heights={BARS_OUT} color={C.signal} dashed />
    </g>
  );
}

function StandardizeLabels({ o }: { o: O }) {
  return (
    <>
      <Label x={o.x} y={o.y - 3.2} size="xs" color={C.fg}>
        Scans
      </Label>
      <Label x={o.x + B_SIZE.w} y={o.y + 1.2} anchor="end" size="xs" color={C.accent}>
        A
      </Label>
      <Label x={o.x + B_SIZE.w} y={o.y + 17.6} anchor="end" size="xs" color={C.signal}>
        B = A + Δg
      </Label>
      <Label x={o.x + 13} y={o.y + 42} anchor="middle" size="xs" color={C.fg}>
        P² standardize
      </Label>
      <Label x={o.x + 13} y={o.y + 67.4} anchor="middle" baseline="top" size="xs" minor>
        Identical: Theorem 1
      </Label>
    </>
  );
}

/* -------------------------------- Group C -------------------------------- */

function Net({ cy, color }: { cy: number; color: string }) {
  const layers = netLayers(cy);
  return (
    <>
      {layers.slice(0, -1).map((col, li) =>
        col.map((y0) =>
          layers[li + 1].map((y1) => (
            <line
              key={`${li}-${y0}-${y1}`}
              x1={NET_X[li]}
              y1={y0}
              x2={NET_X[li + 1]}
              y2={y1}
              strokeWidth={1}
              style={{ stroke: mix(color, 22) }}
              {...NS}
            />
          )),
        ),
      )}
      {layers.map((col, li) =>
        col.map((y) => (
          <circle key={`n${li}-${y}`} cx={NET_X[li]} cy={y} r={1.15} strokeWidth={1} style={{ fill: C.bg, stroke: color }} {...NS} />
        )),
      )}
    </>
  );
}

function NetworksSvg({ o, anim }: { o: O; anim: boolean }) {
  return (
    <g transform={`translate(${o.x} ${o.y})`}>
      <Net cy={STUDENT_Y} color={C.accent} />
      <Net cy={TEACHER_Y} color={C.fg} />

      {/* EMA: student → teacher weights */}
      <line x1={15} x2={15} y1={22.5} y2={42.6} strokeWidth={1.25} strokeDasharray="3 3" style={{ stroke: C.accent }} {...NS}>
        {anim ? <animate attributeName="stroke-dashoffset" from="0" to="-12" dur="1.4s" repeatCount="indefinite" /> : null}
      </line>
      <Arrowhead x={15} y={43} dir="down" color={C.accent} />

      {/* Student predictions → loss; teacher targets → gate → loss */}
      <path d={`M24 ${STUDENT_Y} H${LOSS.x} V${LOSS.y - 3.4}`} strokeWidth={1} style={{ stroke: mix(C.accent, 55) }} {...NS} />
      <path d={TRUSTED_PATH} strokeWidth={1} style={{ stroke: mix(C.fg, 30) }} {...NS} />
      <path
        d={`M${GATE.x} ${GATE.y - 3.2} L${GATE.x + 3.2} ${GATE.y} L${GATE.x} ${GATE.y + 3.2} L${GATE.x - 3.2} ${GATE.y} Z`}
        strokeWidth={1.25}
        style={{ fill: mix(C.warning, 16), stroke: C.warning }}
        {...NS}
      />
      <circle cx={LOSS.x} cy={LOSS.y} r={3.4} strokeWidth={1.25} style={{ fill: mix(C.accent, 12), stroke: C.accent }} {...NS} />

      {/* Pseudo-targets: trusted pass the gate, unreliable ones fade at it. */}
      {anim ? (
        <>
          {[0, 1].map((k) => (
            <circle key={`t${k}`} r={1} style={{ fill: C.accent }}>
              <animateMotion path={TRUSTED_PATH} dur="3.2s" begin={`${-k * 1.6}s`} repeatCount="indefinite" />
            </circle>
          ))}
          {[0, 1].map((k) => (
            <circle key={`w${k}`} r={0.75} style={{ fill: mix(C.fg, 55) }}>
              <animateMotion path={WEAK_PATH} dur="1.6s" begin={`${-0.8 - k * 1.6}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.9;0.9;0" keyTimes="0;0.7;1" dur="1.6s" begin={`${-0.8 - k * 1.6}s`} repeatCount="indefinite" />
            </circle>
          ))}
        </>
      ) : (
        <>
          <circle cx={LOSS.x} cy={44} r={1} style={{ fill: C.accent }} />
          <circle cx={34} cy={52} r={0.75} style={{ fill: mix(C.fg, 40) }} />
        </>
      )}

      {/* Token legend */}
      <circle cx={42} cy={3.2} r={0.9} style={{ fill: C.accent }} />
      <circle cx={42} cy={6.9} r={0.7} style={{ fill: mix(C.fg, 45) }} />
    </g>
  );
}

function NetworkLabels({ o }: { o: O }) {
  const at = (x: number, y: number) => ({ x: o.x + x, y: o.y + y });
  return (
    <Fragment>
      <Label {...at(3, 2.6)} size="sm" color={C.fg}>
        Student
      </Label>
      <Label {...at(3, 6.4)} size="xs" minor>
        T_RF(x̃)
      </Label>
      <Label {...at(44, 3.2)} size="xs" minor>
        Trusted
      </Label>
      <Label {...at(44, 6.9)} size="xs" minor>
        Down-weighted
      </Label>
      <Label {...at(17, 32.8)} size="xs" color={C.accent}>
        EMA α = 0.995
      </Label>
      <Label {...at(LOSS.x - 4.6, LOSS.y)} anchor="end" size="xs" color={C.fg}>
        Consistency
      </Label>
      <Label {...at(GATE.x, GATE.y + 5.4)} anchor="middle" size="xs" color={C.warning}>
        Gate g
      </Label>
      <Label {...at(GATE.x, GATE.y + 8.8)} anchor="middle" size="xs" minor>
        overlap × uncertainty
      </Label>
      <Label {...at(3, 64)} size="sm" color={C.fg}>
        MC-dropout teacher
      </Label>
      <Label {...at(3, 67.8)} size="xs" minor>
        EMA copy · M = 5
      </Label>
    </Fragment>
  );
}
