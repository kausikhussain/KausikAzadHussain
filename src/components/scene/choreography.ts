/**
 * Scroll choreography for the Monolith.
 *
 * Each home section is a "chamber" with its own camera placement and lighting.
 * As the reader scrolls, the scene blends between the state of the section in
 * view and the next one, and the render loop damps toward that target, so the
 * camera move is one continuous dolly through the whole page.
 * Pure data + math only: unit-testable and shared with the static SVG fallback.
 */

/** Home section ids, in page order. */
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
/** `ambient` is the calm, distant variant used behind non-home routes. */
export type SceneStateKey = SceneSectionId | "ambient";

export interface SceneState {
  /** Horizontal placement of the sculpture on screen (−1 left edge … 1 right edge), via film offset. */
  frameX: number;
  /** Vertical aim offset (world units): positive looks higher, so the sculpture sits lower. */
  frameY: number;
  /** Camera distance from the core (world units). Small values put the camera inside the structure. */
  dist: number;
  /** Camera azimuth around the core (radians). */
  orbit: number;
  /** Camera elevation (radians). */
  elev: number;
  /** Amplitude of the slow idle orbit (radians). */
  sway: number;
  /** Overall exposure: metal reflections, key light and glass. */
  exposure: number;
  /** Neural filament brightness. */
  filaments: number;
  /** Pulse travel speed multiplier. */
  flow: number;
  /** Particle field brightness. */
  particles: number;
  /** Volumetric light-shaft strength. */
  shafts: number;
  /** Exponential fog density. */
  fog: number;
  /** Key light tint toward amber (achievements). */
  warm: number;
  /** Key light tint toward violet (research). */
  violet: number;
  /** Key light tint toward the featured-project accents (projects). */
  accent: number;
  /** Lab work lamp: a narrow overhead pool of light, everything else dim. */
  lamp: number;
  /** 0 → 1: the glass cells reorganise into an ordered plate grid. */
  grid: number;
  /** 0 → 1: everything converges into one luminous node. */
  converge: number;
  /** Bloom strength multiplier. */
  bloom: number;
}

export const SCENE_STATE_FIELDS = [
  "frameX",
  "frameY",
  "dist",
  "orbit",
  "elev",
  "sway",
  "exposure",
  "filaments",
  "flow",
  "particles",
  "shafts",
  "fog",
  "warm",
  "violet",
  "accent",
  "lamp",
  "grid",
  "converge",
  "bloom",
] as const satisfies readonly (keyof SceneState)[];

const BASE: SceneState = {
  frameX: 0.3,
  frameY: 0,
  dist: 14,
  orbit: 0.62,
  elev: 0.12,
  sway: 0.1,
  exposure: 1,
  filaments: 1,
  flow: 1,
  particles: 1,
  shafts: 1,
  fog: 0.035,
  warm: 0,
  violet: 0,
  accent: 0,
  lamp: 0,
  grid: 0,
  converge: 0,
  bloom: 1,
};

const s = (patch: Partial<SceneState>): SceneState => ({ ...BASE, ...patch });

/**
 * The script. The sculpture leads in the hero, the camera dollies inside it for
 * About, then each later chamber pushes it back and relights it so content wins.
 */
export const SCENE_STATES: Record<SceneStateKey, SceneState> = {
  // The full sculpture, right of centre, slowly orbiting; the manifesto layers over its left flank.
  hero: s({}),
  // The camera dollies into the structure; filaments frame the left side of the dossier.
  about: s({ frameX: -0.42, frameY: 0.4, dist: 4.2, orbit: 1.05, elev: 0.04, sway: 0.05, exposure: 0.5, filaments: 0.85, particles: 0.7, shafts: 0.55, fog: 0.06, bloom: 0.8 }),
  // Recede: the section draws its own universe.
  expertise: s({ frameX: 0.62, dist: 30, orbit: 1.35, elev: 0.2, exposure: 0.16, filaments: 0.3, particles: 0.35, shafts: 0.2, fog: 0.05, bloom: 0.5 }),
  // A distant backdrop lit by the featured projects' accents.
  projects: s({ frameX: 0.55, frameY: -0.3, dist: 24, orbit: 1.75, elev: 0.18, exposure: 0.32, filaments: 0.45, particles: 0.45, shafts: 0.35, accent: 1, fog: 0.045, bloom: 0.6 }),
  // Work lamp: one overhead pool of warm light.
  lab: s({ frameX: 0.6, dist: 20, orbit: 2.1, elev: 0.38, exposure: 0.2, filaments: 0.25, particles: 0.3, shafts: 0.15, lamp: 1, warm: 0.35, fog: 0.05, bloom: 0.5 }),
  // Cold violet light; the glass cells reorganise into an ordered plate.
  research: s({ frameX: 0.5, dist: 15, orbit: 2.45, elev: 0.1, exposure: 0.45, filaments: 0.4, particles: 0.4, shafts: 0.4, violet: 1, grid: 1, fog: 0.04, bloom: 0.7 }),
  // Calm signal flow, distant.
  github: s({ frameX: 0.6, dist: 26, orbit: 2.8, elev: 0.16, exposure: 0.24, filaments: 0.5, flow: 0.8, particles: 0.4, shafts: 0.25, fog: 0.05, bloom: 0.5 }),
  // Warm key light.
  achievements: s({ frameX: 0.6, dist: 24, orbit: 3.1, elev: 0.14, exposure: 0.32, filaments: 0.35, particles: 0.45, shafts: 0.35, warm: 1, fog: 0.045, bloom: 0.6 }),
  journey: s({ frameX: 0.62, dist: 26, orbit: 3.4, elev: 0.18, exposure: 0.26, filaments: 0.35, particles: 0.4, shafts: 0.3, warm: 0.5, fog: 0.05, bloom: 0.5 }),
  // The assistant: filaments pulse faster.
  kai: s({ frameX: 0.55, dist: 19, orbit: 3.75, elev: 0.1, exposure: 0.32, filaments: 1.15, flow: 2.6, particles: 0.5, shafts: 0.3, fog: 0.045, bloom: 0.8 }),
  // Everything converges into a single luminous node.
  contact: s({ frameX: 0.42, dist: 13, orbit: 4.1, elev: 0.08, exposure: 0.45, filaments: 0.6, flow: 1.4, particles: 0.6, shafts: 0.35, converge: 1, fog: 0.04, bloom: 1 }),
  // Non-home routes: calm, distant, slow.
  ambient: s({ frameX: 0.6, dist: 28, orbit: 0.9, elev: 0.16, sway: 0.08, exposure: 0.24, filaments: 0.35, flow: 0.5, particles: 0.35, shafts: 0.25, fog: 0.05, bloom: 0.5 }),
};

/**
 * Compact screens: the sculpture sits centred, lower and further away, behind the
 * type (the hero adds a legibility scrim), so legibility never depends on the canvas.
 */
export function adaptForCompact(state: SceneState, out: SceneState = { ...state }): SceneState {
  Object.assign(out, state);
  out.frameX = 0;
  out.frameY = state.frameY + 2.2;
  out.dist = state.dist < 8 ? state.dist + 2 : state.dist * 1.35;
  out.exposure = state.exposure * 0.75;
  out.shafts = state.shafts * 0.7;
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
 * Fraction of a section that holds its own state before blending toward the next one.
 * Lower than a "formation" hold because the camera should always feel like it is travelling.
 */
export const HOLD = 0.35;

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

/** Camera constants shared by the live scene and the static fallback. */
export const CAMERA_FOV = 34;
/** World-space centre the camera orbits (the sculpture's core). */
export const CORE_Y = 0;
