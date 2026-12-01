/**
 * Pure maths for the Research chamber's illustrations: polyline helpers, a
 * marching-squares contour tracer, a toy Wi-Fi RSSI field and the P²
 * standardization exactly as the manuscript's equation states it.
 *
 * Everything here is deterministic (no Math.random) so the server and client
 * render identical SVG, and every illustration is clearly a model, never data.
 */

export type Pt = readonly [number, number];

/* -------------------------------------------------------------------------- */
/*  Polylines                                                                  */
/* -------------------------------------------------------------------------- */

export function segLengths(points: readonly Pt[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < points.length; i++) {
    out.push(Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  return out;
}

export function polyLength(points: readonly Pt[]): number {
  return segLengths(points).reduce((a, b) => a + b, 0);
}

/** Point at fraction `t` (0..1) of a polyline's length. */
export function pointAt(points: readonly Pt[], t: number): Pt {
  const lens = segLengths(points);
  const total = lens.reduce((a, b) => a + b, 0);
  let d = Math.min(Math.max(t, 0), 1) * total;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const k = lens[i] === 0 ? 0 : Math.min(d / lens[i], 1);
      const [x0, y0] = points[i];
      const [x1, y1] = points[i + 1];
      return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
    }
    d -= lens[i];
  }
  return points[points.length - 1];
}

export const toPath = (points: readonly Pt[]) => points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");

/** Chevron arrowhead at the end of a polyline. */
export function arrowHead(points: readonly Pt[], size = 6): string {
  const [x1, y1] = points[points.length - 1];
  const [x0, y0] = points[points.length - 2];
  const a = Math.atan2(y1 - y0, x1 - x0);
  const l: Pt = [x1 - size * Math.cos(a - 0.5), y1 - size * Math.sin(a - 0.5)];
  const r: Pt = [x1 - size * Math.cos(a + 0.5), y1 - size * Math.sin(a + 0.5)];
  return `M${r1(l[0])} ${r1(l[1])} L${x1} ${y1} L${r1(r[0])} ${r1(r[1])}`;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/* -------------------------------------------------------------------------- */
/*  Marching squares                                                           */
/* -------------------------------------------------------------------------- */

/** A scalar field sampled on a regular grid: values[j * nx + i]. */
export interface Grid {
  nx: number;
  ny: number;
  values: Float64Array;
}

export function sampleGrid(nx: number, ny: number, f: (u: number, v: number) => number): Grid {
  const values = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) values[j * nx + i] = f(i / (nx - 1), j / (ny - 1));
  }
  return { nx, ny, values };
}

/**
 * Iso-line at `level` as one SVG path of independent segments, scaled to
 * `width × height`. Saddles are resolved by the cell's centre average.
 * Stroke it with round caps; joints are invisible at these densities.
 */
export function contourPath(grid: Grid, level: number, width: number, height: number): string {
  const { nx, ny, values } = grid;
  const sx = width / (nx - 1);
  const sy = height / (ny - 1);
  const out: string[] = [];
  const v = (i: number, j: number) => values[j * nx + i];
  const lerp = (a: number, b: number) => (a === b ? 0.5 : (level - a) / (b - a));

  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = v(i, j); // top-left
      const b = v(i + 1, j); // top-right
      const c = v(i + 1, j + 1); // bottom-right
      const d = v(i, j + 1); // bottom-left
      const idx = (a >= level ? 8 : 0) | (b >= level ? 4 : 0) | (c >= level ? 2 : 0) | (d >= level ? 1 : 0);
      if (idx === 0 || idx === 15) continue;

      const top: Pt = [(i + lerp(a, b)) * sx, j * sy];
      const right: Pt = [(i + 1) * sx, (j + lerp(b, c)) * sy];
      const bottom: Pt = [(i + lerp(d, c)) * sx, (j + 1) * sy];
      const left: Pt = [i * sx, (j + lerp(a, d)) * sy];
      const seg = (p: Pt, q: Pt) => out.push(`M${r1(p[0])} ${r1(p[1])}L${r1(q[0])} ${r1(q[1])}`);

      switch (idx) {
        case 1:
        case 14:
          seg(left, bottom);
          break;
        case 2:
        case 13:
          seg(bottom, right);
          break;
        case 3:
        case 12:
          seg(left, right);
          break;
        case 4:
        case 11:
          seg(top, right);
          break;
        case 6:
        case 9:
          seg(top, bottom);
          break;
        case 7:
        case 8:
          seg(left, top);
          break;
        case 5:
        case 10: {
          const centreHigh = (a + b + c + d) / 4 >= level;
          // 5 = top-right & bottom-left low… resolve by the centre value.
          if ((idx === 5) === centreHigh) {
            seg(left, top);
            seg(bottom, right);
          } else {
            seg(top, right);
            seg(left, bottom);
          }
          break;
        }
      }
    }
  }
  return out.join("");
}

/** Evenly spaced levels strictly inside [min, max] of a grid. */
export function levelsFor(grid: Grid, count: number, lowQ = 0.35, highQ = 0.97): number[] {
  const sorted = Array.from(grid.values).sort((x, y) => x - y);
  const q = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(p * (sorted.length - 1)))];
  const lo = q(lowQ);
  const hi = q(highQ);
  return Array.from({ length: count }, (_, k) => lo + ((hi - lo) * k) / Math.max(1, count - 1));
}

/* -------------------------------------------------------------------------- */
/*  Toy indoor RSSI model (illustrative)                                       */
/* -------------------------------------------------------------------------- */

/** Access points in normalized floor-plan coordinates (0..1). */
export const ACCESS_POINTS: readonly Pt[] = [
  [0.13, 0.22],
  [0.47, 0.16],
  [0.85, 0.3],
  [0.3, 0.8],
  [0.72, 0.76],
];

/** Floor-plan scale used by the propagation model (metres across the plan). */
const PLAN_METRES: Pt = [48, 30];

/**
 * Illustrative log-distance path loss with a gentle deterministic shadowing
 * term, in dBm, for access point `k` at normalized position (u, v).
 * Parameters are textbook-plausible; they are not fitted to any dataset.
 */
export function rssi(k: number, u: number, v: number): number {
  const [ax, ay] = ACCESS_POINTS[k];
  const dx = (u - ax) * PLAN_METRES[0];
  const dy = (v - ay) * PLAN_METRES[1];
  const d = Math.max(Math.hypot(dx, dy), 1);
  const shadow = 2.2 * Math.sin(u * 9.1 + k * 1.7) * Math.cos(v * 7.3 - k * 0.9);
  return -38 - 26 * Math.log10(d) + shadow;
}

/** Illustrative additive gain offset of the second phone (dB). */
export const DEVICE_B_OFFSET = -8;

/** Raw scan of every AP at (u, v) as read by a device with additive offset `dg`. */
export function scanAt(u: number, v: number, dg: number): number[] {
  return ACCESS_POINTS.map((_, k) => rssi(k, u, v) + dg);
}

/**
 * P² active-AP standardization, following the manuscript's equation:
 *   z_j = (x_j − μ_A) / σ_A,  x̃_j = 0.15 + 0.85 · (clip(z_j, −2.5, 2.5) + 2.5) / 5.
 * Every AP in this toy plan is active (above sensitivity) for both devices, so
 * the active set is shared and Theorem 1's additive-offset case applies.
 */
export function p2(scan: readonly number[], eps = 1e-6): number[] {
  const n = scan.length;
  const mu = scan.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(scan.reduce((a, b) => a + (b - mu) ** 2, 0) / n) + eps;
  return scan.map((x) => {
    const z = Math.min(2.5, Math.max(-2.5, (x - mu) / sd));
    return 0.15 + (0.85 * (z + 2.5)) / 5;
  });
}

/** Strongest raw reading at (u, v) for a device with offset `dg`. */
export const rawField = (dg: number) => (u: number, v: number) => Math.max(...scanAt(u, v, dg));

/** Strongest P²-standardized feature at (u, v) for a device with offset `dg`. */
export const p2Field = (dg: number) => (u: number, v: number) => Math.max(...p2(scanAt(u, v, dg)));

/* -------------------------------------------------------------------------- */
/*  Decorative topography                                                      */
/* -------------------------------------------------------------------------- */

/** A smooth multi-peak terrain for backdrops (sum of Gaussians, deterministic). */
export function terrain(u: number, v: number): number {
  const peaks: [number, number, number, number][] = [
    [0.18, 0.3, 0.16, 1],
    [0.62, 0.22, 0.2, 0.8],
    [0.86, 0.72, 0.18, 0.9],
    [0.38, 0.78, 0.22, 0.7],
    [0.55, 0.52, 0.1, 0.45],
  ];
  let h = 0;
  for (const [x, y, s, a] of peaks) h += a * Math.exp(-((u - x) ** 2 + (v - y) ** 2) / (2 * s * s));
  return h + 0.06 * Math.sin(u * 13) * Math.cos(v * 11);
}
