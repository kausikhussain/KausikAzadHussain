/**
 * Media manifest: every image/video asset used to present projects.
 *
 * Honesty rule: `kind` says what an asset IS.
 *  - "screenshot": a real capture of a deployed interface (URL + capture date recorded).
 *  - "artwork": an illustration rendered from this site's own procedural scenes. Never evidence of implementation.
 * Components must show a small "Live capture" / "Illustration" label from `kind`.
 *
 * Files live in /public/assets/** (optimised AVIF/WebP). Populated by scripts/assets/*.
 */
export interface MediaAsset {
  /** Public path, e.g. "/assets/projects/tripsync/desktop.webp". */
  src: string;
  width: number;
  height: number;
  alt: string;
  kind: "screenshot" | "artwork";
  /** Device frame the asset was captured for. */
  device?: "desktop" | "tablet" | "mobile";
  /** For screenshots: the URL that was captured and when (ISO date). */
  capturedFrom?: string;
  capturedAt?: string;
  /** Tiny blurred placeholder (data URL) to avoid layout/colour flash. */
  blurDataURL?: string;
}

export interface ProjectMedia {
  /** Wide cinematic cover (artwork or screenshot) for showcase + case-study intro. */
  cover?: MediaAsset;
  /** Real interface captures, best first. */
  screenshots: MediaAsset[];
  /** Additional illustrations. */
  artwork: MediaAsset[];
}

/** Keyed by project slug. Missing slugs mean "no media yet": components must degrade gracefully. */
export const projectMedia: Record<string, ProjectMedia> = {};

/** Site-wide atmospheric artwork (hero poster, chamber backdrops, textures). Keyed by id. */
export const siteArtwork: Record<string, MediaAsset> = {};
