import { MinHeap } from "./heap";

/**
 * Risk-weighted routing on a grid venue (EXP-01).
 *
 * A simplified, browser-sized version of the idea behind CrowdShield's GraphRouter:
 * crowd risk is folded into the edge cost instead of being used as a filter, so a
 * route bends around danger but still exists when every way out is crowded.
 *
 *   cost(u → v) = distance(u, v) × (1 + λ · risk(v))
 *
 * λ = 0 gives the plain shortest path; larger λ trades length for safety.
 * Walls are the only impassable cells. Solved with Dijkstra on a binary heap.
 */

export interface VenueGrid {
  cols: number;
  rows: number;
  /** 1 = wall (impassable), 0 = open. Length cols × rows, row-major. */
  walls: Uint8Array;
}

export interface RouteResult {
  reachable: boolean;
  /** Cell indices from source to target (inclusive). Empty when unreachable. */
  path: number[];
  /** Total weighted cost (Infinity when unreachable). */
  cost: number;
  /** Geometric length in cell units (diagonal steps count √2). */
  distance: number;
  /** Number of moves (path.length − 1). */
  steps: number;
  /** Σ step length × risk of the cell entered: how much crowd the route walks through. */
  exposure: number;
  /** Cells on the path (excluding the source) with risk ≥ DENSE_THRESHOLD. */
  denseCells: number;
}

/** A cell counts as "dense" for the read-outs at or above this risk. */
export const DENSE_THRESHOLD = 0.5;

/** The edge-cost rule, exported so the UI can quote exactly what it runs. */
export function edgeCost(distance: number, risk: number, lambda: number): number {
  return distance * (1 + lambda * risk);
}

export const cellIndex = (grid: Pick<VenueGrid, "cols">, col: number, row: number) => row * grid.cols + col;
export const cellCol = (grid: Pick<VenueGrid, "cols">, index: number) => index % grid.cols;
export const cellRow = (grid: Pick<VenueGrid, "cols">, index: number) => Math.floor(index / grid.cols);

/**
 * Parses a venue drawn as text: `#` wall, `.` open, `G` gate (source), `E` exit (target).
 * Every row must have the same length.
 */
export function parseVenue(map: readonly string[]): VenueGrid & { gate: number; exit: number } {
  const rows = map.length;
  const cols = map[0]?.length ?? 0;
  const walls = new Uint8Array(cols * rows);
  let gate = -1;
  let exit = -1;
  map.forEach((line, r) => {
    if (line.length !== cols) throw new Error(`venue row ${r} has length ${line.length}, expected ${cols}`);
    for (let c = 0; c < cols; c++) {
      const ch = line[c];
      const i = r * cols + c;
      if (ch === "#") walls[i] = 1;
      else if (ch === "G") gate = i;
      else if (ch === "E") exit = i;
    }
  });
  return { cols, rows, walls, gate, exit };
}

// Neighbour offsets: 4 orthogonal moves first, then 4 diagonals.
const DC = [1, -1, 0, 0, 1, 1, -1, -1];
const DR = [0, 0, 1, -1, 1, -1, 1, -1];
const DIST = [1, 1, 1, 1, Math.SQRT2, Math.SQRT2, Math.SQRT2, Math.SQRT2];

export interface GridRouter {
  readonly grid: VenueGrid;
  /**
   * Cheapest route from `source` to `target` under `cost = d × (1 + λ·risk)`.
   * `risk` holds one value in [0, 1] per cell (values are clamped).
   */
  solve(risk: ArrayLike<number>, lambda: number, source: number, target: number): RouteResult;
}

/**
 * Builds a router with preallocated working buffers: repeated solves (every
 * brush stroke re-plans) reuse the same typed arrays and heap.
 *
 * Diagonal moves are allowed (`diagonal`, default true) but never cut a wall
 * corner: both orthogonal neighbours of a diagonal step must be open.
 */
export function createGridRouter(grid: VenueGrid, { diagonal = true }: { diagonal?: boolean } = {}): GridRouter {
  const { cols, rows, walls } = grid;
  const n = cols * rows;
  const dist = new Float64Array(n);
  const prev = new Int32Array(n);
  const done = new Uint8Array(n);
  const heap = new MinHeap(n * (diagonal ? 8 : 4));
  const moves = diagonal ? 8 : 4;

  const unreachable = (): RouteResult => ({
    reachable: false,
    path: [],
    cost: Infinity,
    distance: 0,
    steps: 0,
    exposure: 0,
    denseCells: 0,
  });

  const riskAt = (risk: ArrayLike<number>, i: number) => {
    const v = risk[i];
    return v > 1 ? 1 : v > 0 ? v : 0;
  };

  function solve(risk: ArrayLike<number>, lambda: number, source: number, target: number): RouteResult {
    if (source < 0 || source >= n || target < 0 || target >= n || walls[source] || walls[target]) {
      return unreachable();
    }
    const l = Math.max(0, lambda);
    dist.fill(Infinity);
    prev.fill(-1);
    done.fill(0);
    heap.clear();
    dist[source] = 0;
    heap.push(source, 0);

    while (heap.size > 0) {
      const u = heap.pop();
      if (done[u]) continue; // stale entry (lazy deletion)
      done[u] = 1;
      if (u === target) break;
      const uc = u % cols;
      const ur = (u - uc) / cols;
      const du = dist[u];
      for (let k = 0; k < moves; k++) {
        const vc = uc + DC[k];
        const vr = ur + DR[k];
        if (vc < 0 || vr < 0 || vc >= cols || vr >= rows) continue;
        const v = vr * cols + vc;
        if (walls[v] || done[v]) continue;
        // No corner cutting through walls on diagonal moves.
        if (k >= 4 && (walls[ur * cols + vc] || walls[vr * cols + uc])) continue;
        const alt = du + edgeCost(DIST[k], riskAt(risk, v), l);
        if (alt < dist[v]) {
          dist[v] = alt;
          prev[v] = u;
          heap.push(v, alt);
        }
      }
    }

    if (!done[target]) return unreachable();

    // Walk back from target; only allocation is the result path itself.
    const path: number[] = [];
    for (let v = target; v !== -1; v = prev[v]) path.push(v);
    path.reverse();

    let distance = 0;
    let exposure = 0;
    let denseCells = 0;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1];
      const b = path[i];
      const step = a % cols !== b % cols && Math.floor(a / cols) !== Math.floor(b / cols) ? Math.SQRT2 : 1;
      const r = riskAt(risk, b);
      distance += step;
      exposure += step * r;
      if (r >= DENSE_THRESHOLD) denseCells++;
    }

    return { reachable: true, path, cost: dist[target], distance, steps: path.length - 1, exposure, denseCells };
  }

  return { grid, solve };
}

/**
 * Adds a soft circular "dab" of crowd density centred at (x, y) in cell units
 * (cell centres sit at c + 0.5). Mutates `density` in place; walls stay at 0.
 * `amount` may be negative to erase. Returns true if anything changed.
 */
export function brush(
  grid: VenueGrid,
  density: Float32Array,
  x: number,
  y: number,
  radius: number,
  amount: number,
): boolean {
  const { cols, rows, walls } = grid;
  const c0 = Math.max(0, Math.floor(x - radius));
  const c1 = Math.min(cols - 1, Math.floor(x + radius));
  const r0 = Math.max(0, Math.floor(y - radius));
  const r1 = Math.min(rows - 1, Math.floor(y + radius));
  let changed = false;
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const i = r * cols + c;
      if (walls[i]) continue;
      const d = Math.hypot(c + 0.5 - x, r + 0.5 - y) / radius;
      if (d >= 1) continue;
      const falloff = 1 - d * d; // smooth, 1 at the centre → 0 at the rim
      const next = Math.min(1, Math.max(0, density[i] + amount * falloff));
      if (next !== density[i]) {
        density[i] = next;
        changed = true;
      }
    }
  }
  return changed;
}
