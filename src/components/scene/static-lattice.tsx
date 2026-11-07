/**
 * Static neural lattice: a server-rendered SVG of the same composition the
 * WebGL scene opens with. It is what everyone sees first (the hero never waits
 * on 3D), and what reduced-motion, low-power and no-WebGL visitors keep.
 *
 * Deterministic: the lattice comes from the shared seeded generator and is
 * projected with the same camera and scene state as the first WebGL frame, so
 * server and client markup match and the crossfade to the live canvas is quiet.
 * No three.js here, so the fallback adds nothing heavy to the first load.
 */
import { generateLattice, type LatticeLayout } from "./lattice-geometry";
import { SCENE_STATES, adaptForCompact, type SceneState } from "./choreography";
import { CAMERA_FOV, CAMERA_Z, HALF_HEIGHT, fitScale } from "./framing";

export type StaticVariant = "home" | "ambient";

/** viewBox per layout, plus the CSS width it is drawn for (to convert point sizes). */
const FRAME = {
  wide: { width: 1600, height: 1000, cssWidth: 1600, nodes: 640, pulses: 34, size: 9 },
  narrow: { width: 900, height: 1800, cssWidth: 400, nodes: 300, pulses: 16, size: 7.5 },
} as const;

/** Matches LOOK.dark in neural-lattice.tsx. */
const LOOK = { node: 0.9, edge: 0.17, pulse: 0.95 };
const DOF = 0.14;
/** Flat SVG marks lack the live halo / additive build-up; these gains keep the same visual weight. */
const NODE_GAIN = 1.15;
const EDGE_GAIN = 2.1;

interface Dot {
  x: string;
  y: string;
  r: string;
  o: string;
}

interface Composition {
  width: number;
  height: number;
  /** Edge paths bucketed by depth (near â†’ far) so far links fade like the live fog. */
  edges: { d: string; opacity: string }[];
  nodes: Dot[];
  hubs: Dot[];
  pulses: Dot[];
}

const f = (n: number) => n.toFixed(1);
const fo = (n: number) => Math.min(1, Math.max(0, n)).toFixed(3);

function depthFog(depth: number, focus: number) {
  const t = Math.min(1, Math.max(0, (depth - (focus + 1)) / 7));
  return 1 - 0.82 * t * t * (3 - 2 * t);
}

/** Scene state for a static variant (compact screens use the centred, dimmed adaptation). */
export function staticState(layout: LatticeLayout, variant: StaticVariant): SceneState {
  const base = variant === "home" ? SCENE_STATES.hero : SCENE_STATES.ambient;
  return layout === "narrow" ? adaptForCompact(base) : { ...base };
}

function compose(layout: LatticeLayout, st: SceneState): Composition {
  const frame = FRAME[layout];
  const aspect = frame.width / frame.height;
  const data = generateLattice({ nodeCount: frame.nodes, pulseCount: frame.pulses, layout });

  // Formation (cluster / grid morph weights), without the live shader's per-node stagger.
  const pos = new Float32Array(data.base);
  for (let i = 0; i < pos.length; i++) {
    let v = data.base[i] + (data.cluster[i] - data.base[i]) * st.cluster;
    v += (data.grid[i] - v) * st.grid;
    pos[i] = v;
  }

  // Same transform chain as the live group: scale â†’ rotate (Euler XYZ: yaw, then tilt) â†’ translate.
  const scale = st.scale * fitScale(layout, aspect);
  const cy = Math.cos(st.yaw);
  const sy = Math.sin(st.yaw);
  const cx = Math.cos(st.tilt);
  const sx = Math.sin(st.tilt);
  const tanHalf = Math.tan(((CAMERA_FOV / 2) * Math.PI) / 180);
  const offX = st.x * HALF_HEIGHT * aspect;
  const offY = st.y * HALF_HEIGHT;
  const focus = CAMERA_Z - st.z;
  const pxToView = frame.width / frame.cssWidth;

  const n = data.nodeCount;
  const sxArr = new Float32Array(n);
  const syArr = new Float32Array(n);
  const depthArr = new Float32Array(n);
  const project = (px: number, py: number, pz: number, out: { x: number; y: number; depth: number }) => {
    const x = px * scale;
    const y = py * scale;
    const z = pz * scale;
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    const y2 = y * cx - z1 * sx;
    const z2 = y * sx + z1 * cx;
    const depth = Math.max(0.1, CAMERA_Z - (z2 + st.z));
    out.x = ((x1 + offX) / (depth * tanHalf * aspect) + 1) * 0.5 * frame.width;
    out.y = (1 - (y2 + offY) / (depth * tanHalf)) * 0.5 * frame.height;
    out.depth = depth;
    return out;
  };

  const p = { x: 0, y: 0, depth: 0 };
  for (let i = 0; i < n; i++) {
    project(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], p);
    sxArr[i] = p.x;
    syArr[i] = p.y;
    depthArr[i] = p.depth;
  }
  const visible = (i: number) => data.rand[i] <= st.density;
  // Like the live shader: links that would stretch between formations dissolve.
  const linked = (a: number, b: number) =>
    !(st.cluster > 0.5 && data.clusterId[a] !== data.clusterId[b]) && !(st.grid > 0.5 && data.twin[a] !== data.twin[b]);

  // Edges, bucketed by mean depth.
  const buckets = ["", "", ""];
  const bucketDepth = [focus - 0.5, focus + 1.5, focus + 4];
  for (let e = 0; e < data.edges.length / 2; e++) {
    const a = data.edges[e * 2];
    const b = data.edges[e * 2 + 1];
    if (!visible(a) || !visible(b) || !linked(a, b)) continue;
    const d = (depthArr[a] + depthArr[b]) / 2;
    const k = d < focus ? 0 : d < focus + 2.5 ? 1 : 2;
    buckets[k] += `M${f(sxArr[a])} ${f(syArr[a])}L${f(sxArr[b])} ${f(syArr[b])}`;
  }
  // SVG strokes don't accumulate like additive GL lines, so they get a little more weight.
  const edgeAlpha = st.edges * Math.sqrt(st.intensity) * LOOK.edge * EDGE_GAIN;
  const edges = buckets
    .map((d, k) => ({ d, opacity: fo(edgeAlpha * depthFog(bucketDepth[k], focus)) }))
    .filter((b) => b.d.length > 0);

  // Nodes: in-focus nodes are crisp dots, out-of-focus ones larger and fainter (shallow depth of field).
  const nodes: Dot[] = [];
  const hubs: Dot[] = [];
  for (let i = 0; i < n; i++) {
    if (!visible(i)) continue;
    const depth = depthArr[i];
    const blur = Math.min(1.4, Math.abs(depth - focus) * DOF);
    const sprite = (frame.size * data.size[i] * (1 + blur * 1.8) * (12 / depth) * pxToView) / 2;
    const wave = 0.5 + 0.5 * Math.sin(-data.layer[i] * 5);
    const alpha =
      (NODE_GAIN * st.intensity * LOOK.node * depthFog(depth, focus) * (0.72 + 0.28 * wave)) / (1 + blur * blur * 3);
    // The live sprite reads as a core plus a soft halo; ~40% of its radius matches that weight as a flat dot.
    nodes.push({ x: f(sxArr[i]), y: f(syArr[i]), r: f(Math.max(0.9, sprite * (0.42 + blur * 0.16))), o: fo(alpha) });
    if (data.hub[i] > 0) hubs.push({ x: f(sxArr[i]), y: f(syArr[i]), r: f(sprite * 1.1), o: fo(alpha * 0.9) });
  }

  // A few signals frozen mid-flight, drawn as short comets (head + two tail points).
  const pulses: Dot[] = [];
  const q = { x: 0, y: 0, depth: 0 };
  for (let k = 0; k < data.pulseEdges.length; k++) {
    const e = data.pulseEdges[k];
    const a = data.edges[e * 2];
    const b = data.edges[e * 2 + 1];
    if (!visible(a) || !visible(b) || !linked(a, b)) continue;
    const head = 0.25 + 0.5 * data.pulsePhase[k];
    for (let tail = 0; tail < 3; tail++) {
      const t = Math.max(0, head - tail * 0.06);
      const e2 = t * t * (3 - 2 * t);
      project(
        pos[a * 3] + (pos[b * 3] - pos[a * 3]) * e2,
        pos[a * 3 + 1] + (pos[b * 3 + 1] - pos[a * 3 + 1]) * e2,
        pos[a * 3 + 2] + (pos[b * 3 + 2] - pos[a * 3 + 2]) * e2,
        q,
      );
      const fade = Math.sin(Math.PI * t);
      const r = ((13 * (0.55 + 0.45 * fade) * (1 - tail * 0.22) * (12 / q.depth) * pxToView) / 2) * 0.32;
      const o = st.pulses * LOOK.pulse * fade * (1 - tail * 0.33) * depthFog(q.depth, focus);
      pulses.push({ x: f(q.x), y: f(q.y), r: f(r), o: fo(o) });
    }
  }

  return { width: frame.width, height: frame.height, edges, nodes, hubs, pulses };
}

const cache = new Map<string, Composition>();
function getComposition(layout: LatticeLayout, state: SceneState): Composition {
  const key = `${layout}:${JSON.stringify(state)}`;
  let c = cache.get(key);
  if (!c) {
    c = compose(layout, state);
    cache.set(key, c);
  }
  return c;
}

/** One static lattice drawing for a given layout and scene state. */
export function StaticLatticeSvg({
  layout,
  state,
  className,
}: {
  layout: LatticeLayout;
  state: SceneState;
  className: string;
}) {
  const c = getComposition(layout, state);
  const gradientId = `static-lattice-hub-${layout}`;
  return (
    <svg
      viewBox={`0 0 ${c.width} ${c.height}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <radialGradient id={gradientId}>
          <stop offset="0" style={{ stopColor: "var(--signal)", stopOpacity: 0.55 }} />
          <stop offset="1" style={{ stopColor: "var(--signal)", stopOpacity: 0 }} />
        </radialGradient>
      </defs>
      <g fill="none" stroke="currentColor" strokeWidth={layout === "wide" ? 0.8 : 1.6} strokeLinecap="round">
        {c.edges.map((e, i) => (
          <path key={i} d={e.d} strokeOpacity={e.opacity} />
        ))}
      </g>
      <g fill={`url(#${gradientId})`}>
        {c.hubs.map((h, i) => (
          <circle key={i} cx={h.x} cy={h.y} r={h.r} opacity={h.o} />
        ))}
      </g>
      <g fill="currentColor">
        {c.nodes.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} opacity={d.o} />
        ))}
      </g>
      <g className="fill-signal">
        {c.pulses.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} opacity={d.o} />
        ))}
      </g>
    </svg>
  );
}

/**
 * Both layouts are rendered and switched by CSS (`md` = the 768px `compact` breakpoint),
 * so the server markup is correct for every viewport with zero layout shift.
 */
export function StaticLattice({ variant }: { variant: StaticVariant }) {
  return (
    <>
      <StaticLatticeSvg
        layout="narrow"
        state={staticState("narrow", variant)}
        className="absolute inset-0 size-full text-foreground md:hidden"
      />
      <StaticLatticeSvg
        layout="wide"
        state={staticState("wide", variant)}
        className="absolute inset-0 hidden size-full text-foreground md:block"
      />
    </>
  );
}
