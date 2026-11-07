/**
 * Skill constellation layout: pure, deterministic data shared by the 3D view
 * and the 2D SVG fallback.
 *
 * Each skill cluster is a "star system": a bright core with one satellite per
 * skill orbiting it. Satellite size follows the honest depth marker
 * (core / working / familiar). Neighbouring cores are joined by faint links so
 * the whole reads as one constellation, and a sparse dust shell adds depth.
 */
import type { SkillCluster } from "@/content";
import { mulberry32 } from "./lattice-geometry";

type Depth = SkillCluster["skills"][number]["depth"];

/** Satellite brightness/size per depth marker. */
export const DEPTH_LEVEL: Record<Depth, number> = { core: 1, working: 0.78, familiar: 0.55 };

/** Bounding radius the camera frames (cores + satellites). */
export const CONSTELLATION_RADIUS = 2.75;

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const DUST_COUNT = 140;

export interface ConstellationData {
  count: number;
  /** xyz per cluster core. */
  cores: Float32Array;
  /** Satellites per cluster, as [x, y, z, level] offsets from the core (rest pose). */
  satellites: { offset: [number, number, number]; level: number; phase: number }[][];
  /** Orbit axis (unit) + angular speed per cluster. */
  orbits: [number, number, number, number][];
  /** Pairs of cluster indices joined by a faint link. */
  links: [number, number][];
  /** Background dust: xyz + level. */
  dust: Float32Array;
}

function hashString(value: string): number {
  // FNV-1a
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Points on a sphere (Fibonacci), returned as unit vectors. */
function fibonacciSphere(n: number, i: number): [number, number, number] {
  const y = 1 - ((i + 0.5) / n) * 2;
  const r = Math.sqrt(Math.max(0, 1 - y * y));
  const theta = i * GOLDEN_ANGLE;
  return [Math.cos(theta) * r, y, Math.sin(theta) * r];
}

function normalise(v: [number, number, number]): [number, number, number] {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

export function buildConstellation(clusters: readonly SkillCluster[]): ConstellationData {
  const count = clusters.length;
  const rng = mulberry32(hashString(clusters.map((c) => c.id).join("|")));

  // Cores: a Fibonacci shell, flattened in depth so every system stays readable face-on.
  const cores = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const [x, y, z] = fibonacciSphere(count, i);
    const r = 1.85 * (0.9 + rng() * 0.18);
    cores[i * 3] = x * r * 1.05;
    cores[i * 3 + 1] = y * r * 0.95;
    cores[i * 3 + 2] = z * r * 0.6;
  }

  const satellites = clusters.map((cluster) => {
    const m = cluster.skills.length;
    return cluster.skills.map((skill, j) => {
      const [x, y, z] = fibonacciSphere(Math.max(1, m), j);
      const r = 0.36 + rng() * 0.26;
      return {
        offset: [x * r, y * r, z * r] as [number, number, number],
        level: DEPTH_LEVEL[skill.depth],
        phase: rng() * Math.PI * 2,
      };
    });
  });

  // Each system orbits its own (mostly vertical) axis, at its own slow tempo.
  const orbits = clusters.map(() => {
    const axis = normalise([(rng() - 0.5) * 0.9, 1, (rng() - 0.5) * 0.9]);
    const speed = (0.1 + rng() * 0.12) * (rng() < 0.5 ? -1 : 1);
    return [axis[0], axis[1], axis[2], speed] as [number, number, number, number];
  });

  // Links: each core to its two nearest neighbours (deduplicated).
  const linkSet = new Set<string>();
  const links: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    const near = Array.from({ length: count }, (_, j) => j)
      .filter((j) => j !== i)
      .map((j) => ({
        j,
        d: Math.hypot(cores[i * 3] - cores[j * 3], cores[i * 3 + 1] - cores[j * 3 + 1], cores[i * 3 + 2] - cores[j * 3 + 2]),
      }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 2);
    for (const { j } of near) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (linkSet.has(key)) continue;
      linkSet.add(key);
      links.push([Math.min(i, j), Math.max(i, j)]);
    }
  }

  // Dust shell behind and around the constellation.
  const dust = new Float32Array(DUST_COUNT * 4);
  for (let i = 0; i < DUST_COUNT; i++) {
    const [x, y, z] = fibonacciSphere(DUST_COUNT, i);
    const r = 2.6 + rng() * 2.6;
    dust[i * 4] = x * r * 1.2;
    dust[i * 4 + 1] = y * r;
    dust[i * 4 + 2] = z * r - 1.2;
    dust[i * 4 + 3] = 0.35 + rng() * 0.65;
  }

  return { count, cores, satellites, orbits, links, dust };
}

/** Rotation of `v` around unit axis `k` by angle `a` (Rodrigues), mirroring the shader. */
export function rotateAround(
  v: readonly [number, number, number],
  k: readonly [number, number, number],
  a: number,
): [number, number, number] {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const dot = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
  const cross: [number, number, number] = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
  return [
    v[0] * c + cross[0] * s + k[0] * dot * (1 - c),
    v[1] * c + cross[1] * s + k[1] * dot * (1 - c),
    v[2] * c + cross[2] * s + k[2] * dot * (1 - c),
  ];
}
