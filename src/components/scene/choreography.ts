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
  "lab",
  "research",
  "github",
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
  // The identity moment: a contained sculpture in the hero's right-hand viewfinder
  // (sections/hero.tsx frames roughly the right 33–40% of the viewport), slowly turning.
  hero: s({ x: 0.575, y: 0, scale: 0.98, yaw: -0.42, tilt: 0.14, sway: 0.12 }),
  // Behind content the lattice is ambience only (~25–35% of hero intensity), and it
  // stays in the right-hand margin, away from the text column. SceneRoot also lays a
  // scrim over the left of the layer once the hero has scrolled away.
  about: s({ x: 0.62, y: 0.02, z: -3, scale: 0.85, yaw: -0.3, tilt: 0.1, sway: 0.1, intensity: 0.32, edges: 0.6, pulses: 0.4, flow: 0.55 }),
  // Recedes almost entirely so the skill constellation (same canvas, drawn in the panel) owns
  // the moment; the content scrim lifts here, so this must stay near-invisible on its own.
  expertise: s({ x: 0.6, z: -10, scale: 0.8, yaw: -0.2, tilt: 0.06, sway: 0.08, intensity: 0.1, edges: 0.35, pulses: 0.12, flow: 0.4, density: 0.6 }),
  // Four clusters, one per featured project (tinted with their accents).
  projects: s({ x: 0.58, z: -3, scale: 0.85, yaw: -0.12, tilt: 0.08, sway: 0.06, intensity: 0.34, edges: 0.6, pulses: 0.45, flow: 0.7, cluster: 1 }),
  // The Lab's experiments draw their own instruments, so the lattice steps far back.
  lab: s({ x: 0.66, z: -9, scale: 0.78, yaw: -0.3, tilt: 0.08, sway: 0.08, intensity: 0.16, edges: 0.4, pulses: 0.2, flow: 0.5, density: 0.55 }),
  // Open-source activity: a calm, distant field with steady signal flow.
  github: s({ x: 0.64, y: -0.02, z: -8, scale: 0.8, yaw: -0.6, tilt: 0.1, sway: 0.1, intensity: 0.24, edges: 0.5, pulses: 0.35, flow: 0.7, density: 0.6 }),
  // Ordered teacher / student twins (DI-UGMT's Mean-Teacher structure).
  research: s({ x: 0.6, z: -3, scale: 0.82, yaw: -0.4, tilt: 0.1, sway: 0.06, intensity: 0.34, edges: 0.7, pulses: 0.45, flow: 0.8, grid: 1 }),
  // A faint, distant field behind the long-form sections.
  achievements: s({ x: 0.64, y: 0.04, z: -8, scale: 0.8, yaw: -0.55, sway: 0.12, intensity: 0.26, edges: 0.5, pulses: 0.3, flow: 0.5, density: 0.65 }),
  journey: s({ x: 0.62, y: -0.04, z: -9, scale: 0.8, yaw: -0.75, tilt: 0.12, sway: 0.12, intensity: 0.24, edges: 0.45, pulses: 0.28, flow: 0.45, density: 0.6 }),
  // The assistant: the field wakes a little, signals flow faster.
  kai: s({ x: 0.6, z: -6, scale: 0.85, yaw: -0.5, sway: 0.12, intensity: 0.3, edges: 0.55, pulses: 0.65, flow: 1.1, density: 0.75 }),
  // Everything converges toward a single bright node.
  contact: s({ x: 0.58, y: 0.02, z: -3, yaw: -0.3, sway: 0.08, intensity: 0.5, edges: 0.3, pulses: 0.3, flow: 0.6, converge: 1 }),
  // Non-home routes: faint, slow, low density, in the right margin.
  ambient: s({ x: 0.62, z: -8, scale: 0.9, yaw: -0.55, tilt: 0.12, sway: 0.12, intensity: 0.24, edges: 0.5, pulses: 0.3, flow: 0.35, density: 0.45 }),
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
