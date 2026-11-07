/**
 * Camera framing shared by the WebGL lattice and its static SVG fallback.
 * Pure math (no three.js) so the fallback can be server-rendered without
 * pulling the 3D bundle into the first load.
 */
import type { LatticeLayout } from "./lattice-geometry";

export const CAMERA_Z = 16;
export const CAMERA_FOV = 32;

/**
 * Render priority of drei <View>s (the skill constellation). The full-frame main pass
 * runs at priority 1, so Views (scissored, no clear) must come after it.
 */
export const MAIN_PASS_PRIORITY = 1;
export const VIEW_INDEX = 2;

/** Visible half-height of the z = 0 plane. */
export const HALF_HEIGHT = Math.tan(((CAMERA_FOV / 2) * Math.PI) / 180) * CAMERA_Z;

/** Visible half-width at which each layout was composed (16:10 desktop, ~1:2 phone). */
const DESIGN_HALF_WIDTH = { wide: 7.34, narrow: 2.3 } as const;

/** Narrower-than-designed viewports scale the lattice down (never up) so it never crowds the copy. */
export function fitScale(layout: LatticeLayout, aspect: number): number {
  const halfW = HALF_HEIGHT * aspect;
  const min = layout === "wide" ? 0.75 : 0.7;
  return Math.min(1, Math.max(min, halfW / DESIGN_HALF_WIDTH[layout]));
}
