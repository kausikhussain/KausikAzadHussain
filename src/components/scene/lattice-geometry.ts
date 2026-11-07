/**
 * Procedural "neural lattice" — the site's identity mark.
 *
 * Pure, deterministic data generation (no three.js, no DOM) so the exact same
 * composition can be rendered by the WebGL scene, by the static SVG fallback on
 * the server, and asserted in unit tests. Every random decision flows from a
 * seeded PRNG; nothing here may call Math.random.
 *
 * The lattice is built in a canonical frame:
 *   u — the "flow" axis (input layer → output layer)
 *   v, w — the plane of each layer (a slightly lens-shaped disc of nodes)
 * and then mapped to world xyz depending on the layout:
 *   wide   (desktop) — flow runs left → right
 *   narrow (compact) — flow runs top → bottom, which fits a portrait screen
 *
 * Three position sets are precomputed per node so the shader can morph between them:
 *   base    — the layered network
 *   cluster — four compact "galaxies", one per featured project
 *   grid    — an ordered teacher / student twin (Mean-Teacher style) structure
 */

export type LatticeLayout = "wide" | "narrow";

export interface LatticeOptions {
  nodeCount: number;
  /** How many edges carry travelling signal pulses. */
  pulseCount: number;
  layout: LatticeLayout;
  seed?: number;
}

export interface LatticeData {
  layout: LatticeLayout;
  nodeCount: number;
  layerCount: number;
  /** xyz per node — layered network. */
  base: Float32Array;
  /** xyz per node — four project clusters. */
  cluster: Float32Array;
  /** xyz per node — teacher / student twin grid. */
  grid: Float32Array;
  /** Uniform random in [0, 1) per node: drives density culling, morph stagger and shimmer. */
  rand: Float32Array;
  /** Relative point size per node (hubs are larger). */
  size: Float32Array;
  /** Normalised layer index (0 = input, 1 = output). */
  layer: Float32Array;
  /** 1 for hub nodes, else 0. */
  hub: Float32Array;
  /** 0..3 — which project cluster a node joins. */
  clusterId: Uint8Array;
  /** 0 = teacher, 1 = student. */
  twin: Uint8Array;
  /** Node index pairs [a0, b0, a1, b1, …]; always between adjacent layers. */
  edges: Uint32Array;
  /** Edge indices (into `edges / 2`) that carry pulses. */
  pulseEdges: Uint32Array;
  /** Cycles per second of flow time. */
  pulseSpeed: Float32Array;
  /** Cycle phase offset in [0, 1). */
  pulsePhase: Float32Array;
}

/** Shared seed: the WebGL scene and the static SVG fallback draw the same lattice. */
export const LATTICE_SEED = 20_270_517;

/** Number of project clusters in the "projects" formation. */
export const CLUSTER_COUNT = 4;

/**
 * Layer profile: share of nodes and disc radius per layer.
 * Wide at the middle, tapering towards a small output layer — reads as a deep
 * network that narrows towards a decision.
 */
const LAYER_PROFILE: readonly { weight: number; radius: number }[] = [
  { weight: 0.13, radius: 1.55 },
  { weight: 0.19, radius: 2.0 },
  { weight: 0.22, radius: 2.2 },
  { weight: 0.2, radius: 2.0 },
  { weight: 0.16, radius: 1.6 },
  { weight: 0.1, radius: 1.05 },
];

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** mulberry32: tiny, fast, deterministic 32-bit PRNG. Returns floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Split `total` into integer counts proportional to `weights` (sums exactly to total). */
export function distribute(total: number, weights: readonly number[]): number[] {
  const sum = weights.reduce((s, w) => s + w, 0);
  const counts = weights.map((w) => Math.max(1, Math.floor((w / sum) * total)));
  let diff = total - counts.reduce((s, c) => s + c, 0);
  // Hand out (or take back) the rounding remainder starting from the widest layers.
  const order = weights.map((w, i) => ({ w, i })).sort((a, b) => b.w - a.w);
  let k = 0;
  while (diff !== 0 && k < 10_000) {
    const idx = order[k % order.length].i;
    if (diff > 0) {
      counts[idx] += 1;
      diff -= 1;
    } else if (counts[idx] > 1) {
      counts[idx] -= 1;
      diff += 1;
    }
    k += 1;
  }
  return counts;
}

/** Cluster centres in world space, ordered like the featured-project cards. */
function clusterCentres(layout: LatticeLayout): { centres: [number, number, number][]; radius: number } {
  if (layout === "wide") {
    return {
      // Compact enough to sit in the right-hand margin like the hero sculpture.
      centres: [
        [-2.7, 0.55, -0.3],
        [-0.9, -0.5, 0.45],
        [0.9, 0.5, -0.45],
        [2.7, -0.5, 0.3],
      ],
      radius: 0.8,
    };
  }
  return {
    centres: [
      [-0.75, 2.9, 0],
      [0.75, 1.0, 0.3],
      [-0.75, -1.0, -0.3],
      [0.75, -2.9, 0],
    ],
    radius: 0.8,
  };
}

/** Canonical (u, v, w) → world (x, y, z). */
function toWorld(layout: LatticeLayout, u: number, v: number, w: number, out: Float32Array, i: number) {
  if (layout === "wide") {
    out[i * 3] = u;
    out[i * 3 + 1] = v;
    out[i * 3 + 2] = w;
  } else {
    out[i * 3] = v;
    out[i * 3 + 1] = -u;
    out[i * 3 + 2] = w;
  }
}

export function generateLattice({ nodeCount, pulseCount, layout, seed = LATTICE_SEED }: LatticeOptions): LatticeData {
  const rng = mulberry32(seed);
  const L = LAYER_PROFILE.length;
  const n = Math.max(L * 2, Math.floor(nodeCount));
  const counts = distribute(
    n,
    LAYER_PROFILE.map((p) => p.weight),
  );

  // Layers are thin, slightly bowed sheets (narrow in w) spaced far enough apart that,
  // seen at the hero's three-quarter angle, each one reads as its own band of nodes.
  const span = layout === "wide" ? 2.2 : 2.5;
  const radiusScale = layout === "wide" ? 1.15 : 0.78;
  const sheet = 0.3;

  // Canonical coordinates, kept for clustering / grid assignment.
  const cu = new Float32Array(n);
  const cv = new Float32Array(n);
  const cw = new Float32Array(n);

  const base = new Float32Array(n * 3);
  const rand = new Float32Array(n);
  const size = new Float32Array(n);
  const layerNorm = new Float32Array(n);
  const hub = new Float32Array(n);
  const layerStart: number[] = [];
  const layerRadius: number[] = [];

  // ---- 1. Layered network -------------------------------------------------
  let idx = 0;
  for (let l = 0; l < L; l++) {
    const m = counts[l];
    const R = LAYER_PROFILE[l].radius * radiusScale;
    const uLayer = -span + (2 * span * l) / (L - 1);
    layerStart.push(idx);
    layerRadius.push(R);
    for (let i = 0; i < m; i++) {
      // Sunflower distribution: ordered, but with organic jitter.
      let rr = Math.sqrt((i + 0.5) / m);
      rr *= 1 + (rng() - 0.5) * 0.14;
      const theta = i * GOLDEN_ANGLE + l * 0.9 + (rng() - 0.5) * 0.28;
      const v = R * rr * Math.cos(theta);
      const w = R * sheet * rr * Math.sin(theta);
      // Layers bow slightly like lenses, plus a little thickness.
      const u = uLayer - 0.12 * rr * rr + (rng() - 0.5) * 0.1;

      cu[idx] = u;
      cv[idx] = v;
      cw[idx] = w;
      toWorld(layout, u, v, w, base, idx);

      rand[idx] = rng();
      const isHub = rng() < 0.05;
      hub[idx] = isHub ? 1 : 0;
      const s = rng();
      size[idx] = isHub ? 1.9 + s * 0.4 : 0.55 + 0.65 * s * s;
      layerNorm[idx] = l / (L - 1);
      idx++;
    }
  }
  layerStart.push(n);

  // ---- 2. Sparse edges between adjacent layers -----------------------------
  const edgeList: number[] = [];
  for (let l = 0; l < L - 1; l++) {
    const a0 = layerStart[l];
    const a1 = layerStart[l + 1];
    const b0 = layerStart[l + 1];
    const b1 = layerStart[l + 2];
    const Ra = layerRadius[l];
    const Rb = layerRadius[l + 1];
    for (let a = a0; a < a1; a++) {
      // Compare positions normalised by layer radius, so layers of different size map topologically.
      const av = cv[a] / Ra;
      const aw = cw[a] / Ra;
      // Rank candidates in the next layer by topological distance. A wide-ish neighbourhood
      // makes links fan out at varied angles (a network), not run in parallel (hair).
      const isHub = hub[a] > 0;
      const keep = isHub ? 28 : 10;
      const best: { i: number; d: number }[] = [];
      for (let b = b0; b < b1; b++) {
        const dv = cv[b] / Rb - av;
        const dw = cw[b] / Rb - aw;
        const d = dv * dv + dw * dw;
        if (best.length < keep) {
          best.push({ i: b, d });
          best.sort((x, y) => x.d - y.d);
        } else if (d < best[keep - 1].d) {
          best[keep - 1] = { i: b, d };
          best.sort((x, y) => x.d - y.d);
        }
      }
      // Ordinary nodes: mostly one link (some none, a few two), biased toward near candidates.
      // Hubs fan out to 5: these fans are what make it read as a network.
      const roll = rng();
      const k = Math.min(best.length, isHub ? 5 : roll < 0.2 ? 0 : roll < 0.88 ? 1 : 2);
      const pool = best.slice();
      for (let j = 0; j < k; j++) {
        const pick = Math.min(pool.length - 1, Math.floor(rng() * (isHub ? 1 : rng()) * pool.length));
        edgeList.push(a, pool[pick].i);
        pool.splice(pick, 1);
      }
    }
  }
  const edges = Uint32Array.from(edgeList);
  const edgeCount = edges.length / 2;

  // ---- 3. Project clusters --------------------------------------------------
  // Assign clusters by quantiles along the flow axis so each node only travels locally.
  const order = Array.from({ length: n }, (_, i) => i).sort(
    (a, b) => cu[a] + cv[a] * 0.12 - (cu[b] + cv[b] * 0.12),
  );
  const clusterId = new Uint8Array(n);
  const perCluster = Math.ceil(n / CLUSTER_COUNT);
  order.forEach((nodeIndex, rank) => {
    clusterId[nodeIndex] = Math.min(CLUSTER_COUNT - 1, Math.floor(rank / perCluster));
  });

  // Each node keeps its direction relative to its group's centroid → a coherent contraction.
  const centroid = Array.from({ length: CLUSTER_COUNT }, () => [0, 0, 0, 0]);
  for (let i = 0; i < n; i++) {
    const c = centroid[clusterId[i]];
    c[0] += base[i * 3];
    c[1] += base[i * 3 + 1];
    c[2] += base[i * 3 + 2];
    c[3] += 1;
  }
  // Per-cluster spread on each axis: directions are normalised by it so the (thin, tall)
  // source slices contract into round galaxies rather than lines.
  const spread = Array.from({ length: CLUSTER_COUNT }, () => [0, 0, 0]);
  for (let i = 0; i < n; i++) {
    const c = centroid[clusterId[i]];
    const cnt = Math.max(1, c[3]);
    const sp = spread[clusterId[i]];
    for (let j = 0; j < 3; j++) sp[j] += (base[i * 3 + j] - c[j] / cnt) ** 2 / cnt;
  }
  for (const sp of spread) for (let j = 0; j < 3; j++) sp[j] = Math.sqrt(sp[j]) || 1;

  const { centres, radius: clusterRadius } = clusterCentres(layout);
  const cluster = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const c = centroid[clusterId[i]];
    const cnt = Math.max(1, c[3]);
    const sp = spread[clusterId[i]];
    // Blend the node's (spread-normalised) direction from its group centroid with a random
    // direction: coherent enough to contract rather than shuffle, round enough to read as a galaxy.
    const rz = rng() * 2 - 1;
    const rphi = rng() * Math.PI * 2;
    const rr = Math.sqrt(1 - rz * rz);
    let dx = 0.45 * ((base[i * 3] - c[0] / cnt) / sp[0]) + rr * Math.cos(rphi);
    let dy = 0.45 * ((base[i * 3 + 1] - c[1] / cnt) / sp[1]) + rr * Math.sin(rphi);
    let dz = 0.45 * ((base[i * 3 + 2] - c[2] / cnt) / sp[2]) + rz;
    const len = Math.hypot(dx, dy, dz) || 1;
    dx /= len;
    dy /= len;
    dz /= len;
    // Dense core, sparse outskirts.
    const r = clusterRadius * (0.12 + 0.88 * Math.pow(rng(), 0.75));
    const [cx, cy, cz] = centres[clusterId[i]];
    cluster[i * 3] = cx + dx * r;
    cluster[i * 3 + 1] = cy + dy * r * 0.82;
    cluster[i * 3 + 2] = cz + dz * r;
  }

  // ---- 4. Teacher / student twin grid --------------------------------------
  const twin = new Uint8Array(n);
  for (let i = 0; i < n; i++) twin[i] = cv[i] >= 0 ? 0 : 1;
  const grid = new Float32Array(n * 3);
  const cell = layout === "wide" ? 0.2 : 0.16;
  const twinOffset = layout === "wide" ? 1.25 : 1.2;
  for (let l = 0; l < L; l++) {
    const uLayer = -span + (2 * span * l) / (L - 1);
    for (let t = 0; t < 2; t++) {
      const members: number[] = [];
      for (let i = layerStart[l]; i < layerStart[l + 1]; i++) if (twin[i] === t) members.push(i);
      if (members.length === 0) continue;
      const cols = Math.max(1, Math.ceil(Math.sqrt(members.length)));
      const rows = Math.ceil(members.length / cols);
      // Rows ordered by v (top first), then each row ordered by w — preserves spatial order.
      members.sort((a, b) => cv[b] - cv[a]);
      for (let r = 0; r < rows; r++) {
        const row = members.slice(r * cols, r * cols + cols).sort((a, b) => cw[a] - cw[b]);
        row.forEach((nodeIndex, c) => {
          const v = (t === 0 ? twinOffset : -twinOffset) + ((rows - 1) / 2 - r) * cell;
          const w = (c - (cols - 1) / 2) * cell;
          toWorld(layout, uLayer, v, w, grid, nodeIndex);
        });
      }
    }
  }

  // ---- 5. Signal pulses ----------------------------------------------------
  const pCount = Math.max(0, Math.min(edgeCount, Math.floor(pulseCount)));
  const pool = Array.from({ length: edgeCount }, (_, i) => i);
  // Partial Fisher–Yates: a random subset without replacement.
  for (let i = 0; i < pCount; i++) {
    const j = i + Math.floor(rng() * (edgeCount - i));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  const pulseEdges = Uint32Array.from(pool.slice(0, pCount));
  const pulseSpeed = new Float32Array(pCount);
  const pulsePhase = new Float32Array(pCount);
  for (let p = 0; p < pCount; p++) {
    const startNode = edges[pulseEdges[p] * 2];
    const coherent = rng() < 0.55;
    if (coherent) {
      // Shared tempo, phase shifted by depth: reads as a forward pass sweeping the layers.
      pulseSpeed[p] = 0.2;
      pulsePhase[p] = (((-layerNorm[startNode] * 0.42 + rng() * 0.06) % 1) + 1) % 1;
    } else {
      pulseSpeed[p] = 0.13 + rng() * 0.13;
      pulsePhase[p] = rng();
    }
  }

  return {
    layout,
    nodeCount: n,
    layerCount: L,
    base,
    cluster,
    grid,
    rand,
    size,
    layer: layerNorm,
    hub,
    clusterId,
    twin,
    edges,
    pulseEdges,
    pulseSpeed,
    pulsePhase,
  };
}
