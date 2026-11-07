/**
 * Scroll choreography for the neural lattice.
 *
 * Each home section has a target "scene state". As the reader scrolls, the
 * scene blends between the state of the section in view and the next one, and
 * the render loop damps toward that target, so motion is always continuous.
 * Pure data + math only: unit-tested and shared with the static SVG fallback.
 */

/** Home section ids, in page order (see BUILD-BRIEF §4). */
export const SECTION_IDS = [
  "hero",
  "about",
  "expertise",
  "projects",
  "research",
  "achievements",
  "journey",
  "kai",
  "contact",
] as const;

export type SceneSectionId = (typeof SECTION_IDS)[number];
/** `ambient` is the faint, slow variant used behind non-home routes. */
export type SceneStateKey = SceneSectionId | "ambient";

export interface SceneState {
  /** Horizontal placement as a fraction of the visible half-width (−1 left edge … 1 right edge). */
  x: number;
  /** Vertical placement as a fraction of the visible half-height. */
  y: number;
  /** World-space depth offset; negative recedes. */
  z: number;
  scale: number;
  /** Base rotation around the vertical axis (radians). */
  yaw: number;
  /** Rotation around the horizontal axis (radians). */
  tilt: number;
  /** Amplitude of the slow idle sway around `yaw` (radians). */
  sway: number;
  /** Node brightness multiplier. */
  intensity: number;
  /** Edge opacity multiplier. */
  edges: number;
  /** Pulse brightness multiplier. */
  pulses: number;
  /** Pulse travel speed multiplier. */
  flow: number;
  /** 0 → 1: morph into the four project clusters. */
  cluster: number;
  /** 0 → 1: morph into the teacher / student twin grid. */
  grid: number;
  /** 0 → 1: converge into a single luminous node. */
  converge: number;
  /** Fraction of nodes drawn. */
  density: number;
}

export const SCENE_STATE_FIELDS = [
  "x",
  "y",
  "z",
  "scale",
  "yaw",
  "tilt",
  "sway",
  "intensity",
  "edges",
  "pulses",
  "flow",
  "cluster",
  "grid",
  "converge",
  "density",
] as const satisfies readonly (keyof SceneState)[];

const BASE: SceneState = {
  x: 0,
  y: 0,
  z: 0,
  scale: 1,
  yaw: -0.6,
  tilt: 0.1,
  sway: 0.2,
  intensity: 1,
  edges: 1,
  pulses: 1,
  flow: 1,
  cluster: 0,
  grid: 0,
  converge: 0,
  density: 1,
};

const s = (patch: Partial<SceneState>): SceneState => ({ ...BASE, ...patch });

/**
 * The script. Tuned to be restrained: the lattice leads in the hero, then
 * steps back so content always wins, and only "performs" at moments with meaning
 * (projects → clusters, research → teacher/student twins, contact → one node).
 */
export const SCENE_STATES: Record<SceneStateKey, SceneState> = {
  // Large on the right half, slowly turning: the identity moment.
  // x ≈ 0.5 centres it in the hero's right-hand viewfinder (see sections/hero.tsx).
  hero: s({ x: 0.5, scale: 0.88, yaw: -0.75, tilt: 0.14, sway: 0.28 }),
  // Drifts left behind the narrative and calms down.
  about: s({ x: -0.5, y: 0.04, z: -1.5, scale: 0.9, yaw: -0.35, tilt: 0.08, sway: 0.14, intensity: 0.55, edges: 0.7, pulses: 0.45, flow: 0.55 }),
  // Recedes so the skill constellation can take focus.
  expertise: s({ z: -5, scale: 0.85, yaw: -0.2, tilt: 0.05, sway: 0.1, intensity: 0.22, edges: 0.45, pulses: 0.2, flow: 0.4, density: 0.8 }),
  // Four clusters, one per featured project.
  projects: s({ z: -1.2, yaw: 0, tilt: 0.06, sway: 0.07, intensity: 0.6, edges: 0.7, pulses: 0.55, flow: 0.7, cluster: 1 }),
  // Ordered teacher / student twins (DI-UGMT's Mean-Teacher structure).
  research: s({ x: 0.38, z: -1.2, scale: 0.9, yaw: -0.42, tilt: 0.1, sway: 0.08, intensity: 0.62, edges: 0.85, pulses: 0.6, flow: 0.8, grid: 1 }),
  // A faint, distant field behind the long-form sections.
  achievements: s({ x: 0.15, y: 0.05, z: -8, scale: 0.8, yaw: -0.6, sway: 0.2, intensity: 0.32, edges: 0.5, pulses: 0.35, flow: 0.5, density: 0.7 }),
  journey: s({ x: -0.25, y: -0.05, z: -9, scale: 0.8, yaw: -0.9, tilt: 0.12, sway: 0.2, intensity: 0.28, edges: 0.45, pulses: 0.3, flow: 0.45, density: 0.65 }),
  // The assistant: the field wakes up a little, signals flow faster.
  kai: s({ x: 0.3, z: -6, scale: 0.85, yaw: -0.5, sway: 0.18, intensity: 0.4, edges: 0.6, pulses: 0.75, flow: 1.1, density: 0.75 }),
  // Everything converges toward a single bright node.
  contact: s({ y: 0.02, z: -2, yaw: -0.3, sway: 0.1, intensity: 0.95, edges: 0.3, pulses: 0.3, flow: 0.6, converge: 1 }),
  // Non-home routes: faint, slow, low density.
  ambient: s({ z: -7, scale: 0.9, yaw: -0.6, tilt: 0.12, sway: 0.22, intensity: 0.3, edges: 0.5, pulses: 0.35, flow: 0.35, density: 0.45 }),
};

/**
 * Compact screens: the lattice sits centred and dimmed behind the text instead
 * of beside it, so legibility never depends on the canvas.
 */
export function adaptForCompact(state: SceneState, out: SceneState = { ...state }): SceneState {
  Object.assign(out, state);
  out.x = 0;
  out.y = state.y * 0.5;
  out.scale = state.scale * 0.95;
  out.intensity = state.intensity * 0.6;
  out.edges = state.edges * 0.8;
  out.pulses = state.pulses * 0.8;
  return out;
}

export function lerpState(a: SceneState, b: SceneState, t: number, out: SceneState): SceneState {
  for (const key of SCENE_STATE_FIELDS) out[key] = a[key] + (b[key] - a[key]) * t;
  return out;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Fraction of a section that holds its own state before blending toward the
 * next one. Keeps each formation readable instead of perpetually in transit.
 */
export const HOLD = 0.5;

export interface SectionBlend {
  /** Index (into the measured list) of the section currently in view. */
  index: number;
  /** Index of the section being blended toward (equals `index` at the end). */
  next: number;
  /** Eased blend weight 0..1 between `index` and `next`. */
  t: number;
}

/**
 * Where is the reader? `tops` are the document-space tops of the measured
 * sections (ascending); `probe` is a document-space y (a line ~60% down the viewport).
 */
export function sectionBlend(tops: readonly number[], probe: number): SectionBlend {
  if (tops.length === 0) return { index: 0, next: 0, t: 0 };
  if (probe <= tops[0]) return { index: 0, next: 0, t: 0 };
  let i = 0;
  while (i < tops.length - 1 && tops[i + 1] <= probe) i++;
  if (i === tops.length - 1) return { index: i, next: i, t: 0 };
  const span = Math.max(1, tops[i + 1] - tops[i]);
  const raw = (probe - tops[i]) / span;
  return { index: i, next: i + 1, t: smoothstep(HOLD, 1, raw) };
}

/** The hero composition, used by the static fallback so it matches the first WebGL frame. */
export function heroComposition(compact: boolean): SceneState {
  return compact ? adaptForCompact(SCENE_STATES.hero) : { ...SCENE_STATES.hero };
}
