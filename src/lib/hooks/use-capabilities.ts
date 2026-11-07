"use client";

import { useEffect, useState } from "react";

export interface Capabilities {
  /** Resolved after mount. Before that, everything is conservative (static). */
  ready: boolean;
  reducedMotion: boolean;
  /** Touch-first device (coarse pointer, no hover). */
  coarsePointer: boolean;
  /** Narrow viewport (< 768px). */
  compact: boolean;
  /** Heuristic for weak hardware or data-saver mode. */
  lowPower: boolean;
  /** WebGL2 or WebGL available. */
  webgl: boolean;
  /** Final gate for the full interactive 3D scene. */
  allow3D: boolean;
}

const CONSERVATIVE: Capabilities = {
  ready: false,
  reducedMotion: true,
  coarsePointer: false,
  compact: false,
  lowPower: true,
  webgl: false,
  allow3D: false,
};

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function detect(): Capabilities {
  const mq = (q: string) => window.matchMedia(q).matches;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const reducedMotion = mq("(prefers-reduced-motion: reduce)");
  const coarsePointer = mq("(pointer: coarse)") && !mq("(hover: hover)");
  const compact = mq("(max-width: 767px)");
  const cores = nav.hardwareConcurrency ?? 8;
  const memory = nav.deviceMemory ?? 8;
  const saveData = Boolean(nav.connection?.saveData);
  const lowPower = saveData || cores <= 2 || memory <= 2;
  const webgl = hasWebGL();
  return {
    ready: true,
    reducedMotion,
    coarsePointer,
    compact,
    lowPower,
    webgl,
    // Mobile still gets 3D (a lighter variant) unless it is low-power or the user prefers reduced motion.
    allow3D: webgl && !reducedMotion && !lowPower,
  };
}

/**
 * Device/preference capabilities used to choose between the interactive 3D
 * scene, a lighter mobile variant and a static fallback.
 * Updates live when the user toggles reduced motion or resizes across the breakpoint.
 */
export function useCapabilities(): Capabilities {
  const [caps, setCaps] = useState<Capabilities>(CONSERVATIVE);

  useEffect(() => {
    const update = () => setCaps(detect());
    update();
    const queries = ["(prefers-reduced-motion: reduce)", "(max-width: 767px)", "(pointer: coarse)"].map((q) =>
      window.matchMedia(q),
    );
    queries.forEach((m) => m.addEventListener("change", update));
    return () => queries.forEach((m) => m.removeEventListener("change", update));
  }, []);

  return caps;
}
