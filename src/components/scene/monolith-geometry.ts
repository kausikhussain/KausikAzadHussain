/**
 * The Monolith: a deterministic, procedural "lattice cathedral".
 *
 * Pure data (no three.js), so the server-rendered SVG fallback and the live
 * WebGL scene are built from exactly the same structure:
 *  - points on a 3D grid, kept inside a cathedral-like profile with a hollow nave
 *  - struts between neighbouring points (columns dominate, with cross-bracing)
 *  - glass cells in the voxels between them (cubes and thin panes)
 *  - neural filaments threading upward through the structure, a few streaming out
 *  - a particle field and three light shafts around it
 */

export type MonolithLayout = "wide" | "narrow";

/** Seeded PRNG: identical structure on the server and the client. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Vec3 = [number, number, number];

export interface Strut {
  a: Vec3;
  b: Vec3;
  /** Cross-section width (world units). */
  thickness: number;
  /** 0 = column, 1 = beam, 2 = brace, 3 = spire. */
  kind: 0 | 1 | 2 | 3;
}

export interface Cell {
  position: Vec3;
  scale: Vec3;
  /** Target in the research "plate" formation. */
  gridPosition: Vec3;
  seed: number;
  /** Lit cells carry a faint internal signal glow. */
  lit: boolean;
}

export interface Shaft {
  /** Apex of the cone (light source). */
  origin: Vec3;
  /** Unit direction of the beam. */
  direction: Vec3;
  length: number;
  radius: number;
  strength: number;
}

export interface MonolithData {
  struts: Strut[];
  cells: Cell[];
  /** Control points of each neural filament. */
  filaments: Vec3[][];
  /** Particle positions (xyz) and seeds. */
  particles: Float32Array;
  particleSeeds: Float32Array;
  shafts: Shaft[];
  /** Bounding half-extents of the core structure. */
  extent: Vec3;
}

const BUDGET = {
  wide: { cellChance: 0.42, maxCells: 170, filaments: 16, outward: 5, particles: 1800 },
  narrow: { cellChance: 0.3, maxCells: 80, filaments: 9, outward: 3, particles: 520 },
} as const;

/* Grid: 9 columns × 12 levels × 5 bays. */
const NI = 4; // i ∈ [−4, 4]
const NJ = 11; // j ∈ [0, 11]
const NK = 2; // k ∈ [−2, 2]
const SX = 0.86;
const SY = 0.7;
const SZ = 0.86;
const Y0 = -(NJ * SY) / 2;

const sstep = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** Cathedral profile: a pedestal waist, a broad body and a tapering spire. */
function radiusAt(v: number) {
  return Math.max(0.18, 0.5 + 0.5 * sstep(0.04, 0.3, v) - 0.72 * sstep(0.62, 1, v));
}

function inside(i: number, j: number, k: number) {
  const u = i / NI;
  const w = k / NK;
  const v = j / NJ;
  const r = radiusAt(v);
  const p = 2.6;
  if (Math.abs(u) ** p + Math.abs(w * 0.92) ** p > r ** p + 1e-6) return false;
  // The nave: a hollow, arched interior the camera can dolly into.
  const arch = 0.3 + 0.25 * Math.sqrt(Math.max(0, 1 - (u / 0.5) ** 2));
  if (Math.abs(u) < 0.5 && Math.abs(w) < 0.6 && v > 0.1 && v < arch) return false;
  return true;
}

const pos = (i: number, j: number, k: number): Vec3 => [i * SX, Y0 + j * SY, k * SZ];
const key = (i: number, j: number, k: number) => `${i},${j},${k}`;

export function generateMonolith(layout: MonolithLayout): MonolithData {
  const budget = BUDGET[layout];
  const rand = mulberry32(layout === "wide" ? 0x5eed1 : 0x5eed2);

  // 1 — Points.
  const kept = new Set<string>();
  for (let j = 0; j <= NJ; j++)
    for (let i = -NI; i <= NI; i++) for (let k = -NK; k <= NK; k++) if (inside(i, j, k)) kept.add(key(i, j, k));
  const has = (i: number, j: number, k: number) => kept.has(key(i, j, k));
  const boundary = (i: number, j: number, k: number) =>
    !has(i + 1, j, k) || !has(i - 1, j, k) || !has(i, j, k + 1) || !has(i, j, k - 1);

  // 2 — Struts. Columns dominate (the cathedral reads vertical), beams and braces are sparser.
  const struts: Strut[] = [];
  for (let j = 0; j <= NJ; j++)
    for (let i = -NI; i <= NI; i++)
      for (let k = -NK; k <= NK; k++) {
        if (!has(i, j, k)) continue;
        const outer = boundary(i, j, k);
        if (has(i, j + 1, k) && rand() < (outer ? 0.96 : 0.6))
          struts.push({ a: pos(i, j, k), b: pos(i, j + 1, k), thickness: outer ? 0.05 : 0.03, kind: 0 });
        if (has(i + 1, j, k) && rand() < (outer ? 0.62 : 0.32))
          struts.push({ a: pos(i, j, k), b: pos(i + 1, j, k), thickness: 0.024, kind: 1 });
        if (has(i, j, k + 1) && rand() < (outer ? 0.55 : 0.28))
          struts.push({ a: pos(i, j, k), b: pos(i, j, k + 1), thickness: 0.022, kind: 1 });
        if (outer && has(i + 1, j + 1, k) && rand() < 0.1)
          struts.push({ a: pos(i, j, k), b: pos(i + 1, j + 1, k), thickness: 0.016, kind: 2 });
        if (outer && has(i - 1, j + 1, k) && rand() < 0.1)
          struts.push({ a: pos(i, j, k), b: pos(i - 1, j + 1, k), thickness: 0.016, kind: 2 });
      }
  // Spire: a thin mast and two flanking needles above the crown.
  const top = Y0 + NJ * SY;
  struts.push({ a: [0, top, 0], b: [0, top + 2.6, 0], thickness: 0.03, kind: 3 });
  struts.push({ a: [-SX, top - SY, 0], b: [-SX, top + 1.2, 0], thickness: 0.02, kind: 3 });
  struts.push({ a: [SX, top - SY, 0], b: [SX, top + 1.5, 0], thickness: 0.02, kind: 3 });
  // Plinth: long low beams that ground the sculpture.
  struts.push({ a: [-3.6, Y0 - 0.25, -1.2], b: [3.6, Y0 - 0.25, -1.2], thickness: 0.04, kind: 1 });
  struts.push({ a: [-3.6, Y0 - 0.25, 1.2], b: [3.6, Y0 - 0.25, 1.2], thickness: 0.04, kind: 1 });

  // 3 — Glass cells in voxels with at least six of their eight corners present.
  const candidates: Cell[] = [];
  for (let j = 0; j < NJ; j++)
    for (let i = -NI; i < NI; i++)
      for (let k = -NK; k < NK; k++) {
        let corners = 0;
        for (let d = 0; d < 8; d++) if (has(i + (d & 1), j + ((d >> 1) & 1), k + ((d >> 2) & 1))) corners++;
        if (corners < 6) continue;
        if (rand() > budget.cellChance) continue;
        const pane = rand() < 0.34;
        const axis = Math.floor(rand() * 3);
        const scale: Vec3 = [SX * 0.8, SY * 0.8, SZ * 0.8];
        if (pane) scale[axis] = 0.05;
        candidates.push({
          position: [(i + 0.5) * SX, Y0 + (j + 0.5) * SY, (k + 0.5) * SZ],
          scale,
          gridPosition: [0, 0, 0],
          seed: rand(),
          lit: rand() < 0.14,
        });
      }
  const cells = candidates.slice(0, budget.maxCells);

  // Research plate: an ordered wall of glass tiles, sorted by height so the reorganisation reads as a sweep.
  const sorted = cells.map((c, index) => ({ c, index })).sort((a, b) => a.c.position[1] - b.c.position[1] || a.c.position[0] - b.c.position[0]);
  const cols = Math.ceil(Math.sqrt(cells.length * 1.5));
  const rows = Math.ceil(cells.length / cols);
  const pitch = 0.62;
  sorted.forEach(({ c }, n) => {
    const col = n % cols;
    const row = Math.floor(n / cols);
    c.gridPosition = [(col - (cols - 1) / 2) * pitch, ((rows - 1) / 2 - row) * pitch, 0.4];
  });

  // 4 — Filaments: random walks upward through kept points, softened by a slight outward bulge.
  const pointList = [...kept].map((k) => k.split(",").map(Number) as Vec3);
  const filaments: Vec3[][] = [];
  for (let f = 0; f < budget.filaments; f++) {
    const lows = pointList.filter(([, j]) => j <= 2);
    let [i, j, k] = lows[Math.floor(rand() * lows.length)];
    const ctrl: Vec3[] = [];
    let guard = 0;
    while (j <= NJ && guard++ < 40) {
      const p = pos(i, j, k);
      const bulge = 0.12 + rand() * 0.18;
      ctrl.push([p[0] * (1 + bulge * 0.4) + (rand() - 0.5) * 0.3, p[1] + (rand() - 0.5) * 0.2, p[2] * (1 + bulge * 0.4) + (rand() - 0.5) * 0.3]);
      const moves: Vec3[] = [
        [i + 1, j + 1, k],
        [i - 1, j + 1, k],
        [i, j + 1, k + 1],
        [i, j + 1, k - 1],
        [i, j + 2, k],
        [i + 1, j + 2, k - 1],
        [i - 1, j + 2, k + 1],
      ];
      const options = moves.filter(([a, b, c]) => has(a, b, c));
      if (options.length === 0) break;
      [i, j, k] = options[Math.floor(rand() * options.length)];
    }
    if (ctrl.length >= 3) filaments.push(ctrl);
  }
  // Outward filaments: leave the structure and arc away to the left, into the dark.
  for (let f = 0; f < budget.outward; f++) {
    const start = pointList[Math.floor(rand() * pointList.length)];
    const p = pos(start[0], start[1], start[2]);
    const endX = -7.5 - rand() * 5;
    const endY = p[1] + (rand() - 0.4) * 5;
    const endZ = (rand() - 0.5) * 6;
    const ctrl: Vec3[] = [];
    for (let s = 0; s <= 5; s++) {
      const t = s / 5;
      ctrl.push([
        p[0] + (endX - p[0]) * t,
        p[1] + (endY - p[1]) * t + Math.sin(t * Math.PI) * (0.8 + rand() * 0.8),
        p[2] + (endZ - p[2]) * t + Math.sin(t * Math.PI * 2) * 0.4,
      ]);
    }
    filaments.push(ctrl);
  }

  // 5 — Particle field: a loose cylinder of dust around the core.
  const particles = new Float32Array(budget.particles * 3);
  const particleSeeds = new Float32Array(budget.particles);
  for (let n = 0; n < budget.particles; n++) {
    const a = rand() * Math.PI * 2;
    const r = 1.5 + Math.sqrt(rand()) * 11;
    particles[n * 3] = Math.cos(a) * r;
    particles[n * 3 + 1] = -6 + rand() * 13;
    particles[n * 3 + 2] = Math.sin(a) * r * 0.8;
    particleSeeds[n] = rand();
  }

  // 6 — Light shafts from high on the left, raking down through the structure.
  const shafts: Shaft[] = [
    { origin: [-7, 11, -3], direction: norm([0.55, -1, 0.22]), length: 22, radius: 3.6, strength: 1 },
    { origin: [-3.5, 12, -5], direction: norm([0.3, -1, 0.42]), length: 22, radius: 2.2, strength: 0.7 },
    { origin: [3.5, 12, -4], direction: norm([-0.2, -1, 0.3]), length: 20, radius: 1.6, strength: 0.45 },
  ];

  return { struts, cells, filaments, particles, particleSeeds, shafts, extent: [NI * SX, (NJ * SY) / 2, NK * SZ] };
}

function norm(v: Vec3): Vec3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

/** Uniform Catmull-Rom sampling of a control polyline (used by the static fallback). */
export function sampleCurve(ctrl: readonly Vec3[], perSegment: number): Vec3[] {
  const out: Vec3[] = [];
  const n = ctrl.length;
  for (let s = 0; s < n - 1; s++) {
    const p0 = ctrl[Math.max(0, s - 1)];
    const p1 = ctrl[s];
    const p2 = ctrl[s + 1];
    const p3 = ctrl[Math.min(n - 1, s + 2)];
    for (let q = 0; q < perSegment; q++) {
      const t = q / perSegment;
      const t2 = t * t;
      const t3 = t2 * t;
      const v: Vec3 = [0, 0, 0];
      for (let d = 0; d < 3; d++) {
        v[d] =
          0.5 *
          (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3);
      }
      out.push(v);
    }
  }
  out.push(ctrl[n - 1]);
  return out;
}

/**
 * Camera for a given placement (shared by WebGL and the SVG fallback).
 * Returns the eye position and the look-at target.
 */
export function cameraPose(orbit: number, elev: number, dist: number, frameY: number) {
  const eye: Vec3 = [Math.sin(orbit) * Math.cos(elev) * dist, Math.sin(elev) * dist + frameY * 0.35, Math.cos(orbit) * Math.cos(elev) * dist];
  const target: Vec3 = [0, frameY, 0];
  return { eye, target };
}
