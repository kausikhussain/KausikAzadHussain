/**
 * Static Monolith: a server-rendered SVG of the same composition the WebGL scene
 * opens with (same procedural structure, same camera). It is what everyone sees
 * first (the hero never waits on 3D) and what reduced-motion, low-power and
 * no-WebGL visitors keep when no rendered poster is available.
 *
 * Deterministic (seeded generator, fixed precision), so server and client markup match.
 * No three.js here, so the fallback adds nothing heavy to the first load.
 */
import { cameraPose, generateMonolith, sampleCurve, type MonolithLayout, type Vec3 } from "./monolith-geometry";
import { CAMERA_FOV, SCENE_STATES, adaptForCompact, type SceneState } from "./choreography";

export type StaticVariant = "home" | "ambient";

const FRAME = {
  wide: { width: 1600, height: 1000, cssScale: 1, particles: 260 },
  narrow: { width: 900, height: 1800, cssScale: 2.2, particles: 90 },
} as const;

const f = (n: number) => n.toFixed(1);
const fo = (n: number) => Math.min(1, Math.max(0, n)).toFixed(3);

type V2 = { x: number; y: number; depth: number };

function makeProjector(layout: MonolithLayout, st: SceneState) {
  const frame = FRAME[layout];
  const aspect = frame.width / frame.height;
  const { eye, target } = cameraPose(st.orbit, st.elev, st.dist, st.frameY);
  const fwd = norm(sub(target, eye));
  const right = norm(cross(fwd, [0, 1, 0]));
  const up = cross(right, fwd);
  const tanHalf = Math.tan(((CAMERA_FOV / 2) * Math.PI) / 180);
  const focal = frame.height / 2 / tanHalf;
  return {
    focal,
    project(p: Vec3): V2 {
      const d = sub(p, eye);
      const depth = Math.max(0.1, dot(d, fwd));
      const nx = dot(d, right) / (depth * tanHalf * aspect) + st.frameX;
      const ny = dot(d, up) / (depth * tanHalf);
      return { x: ((nx + 1) / 2) * frame.width, y: ((1 - ny) / 2) * frame.height, depth };
    },
  };
}

function hull(points: V2[]): V2[] {
  const pts = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const cr = (o: V2, a: V2, b: V2) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: V2[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cr(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: V2[] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cr(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

interface Composition {
  width: number;
  height: number;
  shafts: { points: string; x1: string; y1: string; x2: string; y2: string; o: string }[];
  struts: { d: string; w: string; o: string }[];
  cells: { points: string; lit: boolean; o: string }[];
  filaments: string[];
  dust: { x: string; y: string; r: string; o: string }[];
  core: { x: string; y: string; r: string };
}

function fog(depth: number, density: number) {
  const d = depth * density;
  return Math.exp(-d * d);
}

function compose(layout: MonolithLayout, st: SceneState): Composition {
  const frame = FRAME[layout];
  const data = generateMonolith(layout);
  const { project, focal } = makeProjector(layout, st);

  // Struts bucketed by width/opacity so the SVG stays a handful of paths.
  const buckets = new Map<string, string>();
  for (const s of data.struts) {
    const a = project(s.a);
    const b = project(s.b);
    const depth = (a.depth + b.depth) / 2;
    const w = Math.max(0.6, (s.thickness * focal) / depth) * 0.9;
    const o = (s.kind === 2 ? 0.35 : 0.62) * fog(depth, st.fog);
    const k = `${f(w)}|${fo(Math.round(o * 20) / 20)}`;
    buckets.set(k, (buckets.get(k) ?? "") + `M${f(a.x)} ${f(a.y)}L${f(b.x)} ${f(b.y)}`);
  }
  const struts = [...buckets.entries()].map(([k, d]) => {
    const [w, o] = k.split("|");
    return { d, w, o };
  });

  const cells = data.cells.map((c) => {
    const corners: V2[] = [];
    for (let n = 0; n < 8; n++) {
      corners.push(
        project([
          c.position[0] + (n & 1 ? 0.5 : -0.5) * c.scale[0],
          c.position[1] + (n & 2 ? 0.5 : -0.5) * c.scale[1],
          c.position[2] + (n & 4 ? 0.5 : -0.5) * c.scale[2],
        ]),
      );
    }
    const depth = corners.reduce((sum, p) => sum + p.depth, 0) / 8;
    return {
      points: hull(corners)
        .map((p) => `${f(p.x)},${f(p.y)}`)
        .join(" "),
      lit: c.lit,
      o: fo(fog(depth, st.fog)),
    };
  });

  const filaments = data.filaments.map((ctrl) =>
    sampleCurve(ctrl, 6)
      .map((p, i) => {
        const q = project(p);
        return `${i === 0 ? "M" : "L"}${f(q.x)} ${f(q.y)}`;
      })
      .join(""),
  );

  const shafts = data.shafts.map((s) => {
    const apex = project(s.origin);
    const baseCentre: Vec3 = [s.origin[0] + s.direction[0] * s.length, s.origin[1] + s.direction[1] * s.length, s.origin[2] + s.direction[2] * s.length];
    // Spread the base perpendicular to the beam in screen space.
    const bc = project(baseCentre);
    const dx = bc.x - apex.x;
    const dy = bc.y - apex.y;
    const len = Math.hypot(dx, dy) || 1;
    const half = (s.radius * focal) / bc.depth;
    const px = (-dy / len) * half;
    const py = (dx / len) * half;
    return {
      points: `${f(apex.x)},${f(apex.y)} ${f(bc.x + px)},${f(bc.y + py)} ${f(bc.x - px)},${f(bc.y - py)}`,
      x1: f(apex.x),
      y1: f(apex.y),
      x2: f(bc.x),
      y2: f(bc.y),
      o: fo(s.strength * st.shafts * 0.2),
    };
  });

  const dust: Composition["dust"] = [];
  const count = Math.min(frame.particles, data.particleSeeds.length);
  for (let n = 0; n < count; n++) {
    const p = project([data.particles[n * 3], data.particles[n * 3 + 1], data.particles[n * 3 + 2]]);
    if (p.x < 0 || p.x > frame.width || p.y < 0 || p.y > frame.height) continue;
    const seed = data.particleSeeds[n];
    dust.push({ x: f(p.x), y: f(p.y), r: f(Math.max(0.6, ((0.6 + seed) * 22 * frame.cssScale) / p.depth)), o: fo(0.28 * fog(p.depth, st.fog * 0.7)) });
  }

  const c = project([0, 0, 0]);
  return {
    width: frame.width,
    height: frame.height,
    shafts,
    struts,
    cells,
    filaments,
    dust,
    core: { x: f(c.x), y: f(c.y), r: f((1.6 * focal) / c.depth) },
  };
}

const cache = new Map<string, Composition>();
function getComposition(layout: MonolithLayout, state: SceneState): Composition {
  const key = `${layout}:${JSON.stringify(state)}`;
  let c = cache.get(key);
  if (!c) {
    c = compose(layout, state);
    cache.set(key, c);
  }
  return c;
}

export function staticState(layout: MonolithLayout, variant: StaticVariant): SceneState {
  const base = variant === "home" ? SCENE_STATES.hero : SCENE_STATES.ambient;
  return layout === "narrow" ? adaptForCompact(base) : { ...base };
}

export function StaticMonolithSvg({ layout, state, className }: { layout: MonolithLayout; state: SceneState; className: string }) {
  const c = getComposition(layout, state);
  const id = `monolith-${layout}`;
  return (
    <svg viewBox={`0 0 ${c.width} ${c.height}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" className={className}>
      <defs>
        <radialGradient id={`${id}-core`}>
          <stop offset="0" style={{ stopColor: "var(--foreground)", stopOpacity: 0.95 }} />
          <stop offset="0.08" style={{ stopColor: "var(--signal)", stopOpacity: 0.7 }} />
          <stop offset="0.4" style={{ stopColor: "var(--signal)", stopOpacity: 0.12 }} />
          <stop offset="1" style={{ stopColor: "var(--signal)", stopOpacity: 0 }} />
        </radialGradient>
        <radialGradient id={`${id}-air`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" style={{ stopColor: "var(--cobalt)", stopOpacity: 0.22 }} />
          <stop offset="1" style={{ stopColor: "var(--cobalt)", stopOpacity: 0 }} />
        </radialGradient>
        {c.shafts.map((s, i) => (
          <linearGradient key={i} id={`${id}-shaft-${i}`} gradientUnits="userSpaceOnUse" x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2}>
            <stop offset="0" style={{ stopColor: "var(--foreground)", stopOpacity: 0 }} />
            <stop offset="0.35" style={{ stopColor: "var(--foreground)", stopOpacity: 1 }} />
            <stop offset="1" style={{ stopColor: "var(--foreground)", stopOpacity: 0 }} />
          </linearGradient>
        ))}
      </defs>
      <circle cx={c.core.x} cy={c.core.y} r={Number(c.core.r) * 4} fill={`url(#${id}-air)`} />
      {c.shafts.map((s, i) => (
        <polygon key={i} points={s.points} fill={`url(#${id}-shaft-${i})`} opacity={s.o} />
      ))}
      <g fill="currentColor">
        {c.dust.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} opacity={d.o} />
        ))}
      </g>
      <g strokeLinecap="round" fill="none" style={{ stroke: "var(--silver)" }}>
        {c.struts.map((s, i) => (
          <path key={i} d={s.d} strokeWidth={s.w} strokeOpacity={s.o} />
        ))}
      </g>
      <g strokeWidth={0.8}>
        {c.cells.map((cell, i) => (
          <polygon
            key={i}
            points={cell.points}
            opacity={cell.o}
            style={{
              fill: cell.lit ? "color-mix(in oklab, var(--signal) 22%, transparent)" : "color-mix(in oklab, var(--foreground) 5%, transparent)",
              stroke: "color-mix(in oklab, var(--foreground) 32%, transparent)",
            }}
          />
        ))}
      </g>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "var(--signal)" }}>
        {c.filaments.map((d, i) => (
          <path key={`g${i}`} d={d} strokeWidth={5} strokeOpacity={0.08} />
        ))}
        {c.filaments.map((d, i) => (
          <path key={`l${i}`} d={d} strokeWidth={1.3} strokeOpacity={0.6} />
        ))}
      </g>
      <circle cx={c.core.x} cy={c.core.y} r={c.core.r} fill={`url(#${id}-core)`} />
    </svg>
  );
}

/**
 * Both layouts are rendered and switched by CSS (`md` = the 768px `compact` breakpoint),
 * so the server markup is correct for every viewport with zero layout shift.
 */
export function StaticMonolith({ variant }: { variant: StaticVariant }) {
  return (
    <>
      <StaticMonolithSvg layout="narrow" state={staticState("narrow", variant)} className="absolute inset-0 size-full text-foreground md:hidden" />
      <StaticMonolithSvg layout="wide" state={staticState("wide", variant)} className="absolute inset-0 hidden size-full text-foreground md:block" />
    </>
  );
}

/* tiny vector helpers */
function sub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function dot(a: Vec3, b: Vec3) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function norm(a: Vec3): Vec3 {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}
