"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

/**
 * Scene colours, read from the design tokens in globals.css (never hard-coded),
 * so the WebGL scene follows the theme exactly like the DOM does.
 */
export interface ScenePalette {
  dark: boolean;
  /** --background: the observatory's air (clear colour and fog). */
  background: string;
  /** --foreground: ivory in dark, ink in light. */
  node: string;
  /** --signal: cyan in dark, deep blue in light. */
  signalA: string;
  /** --signal-2: electric blue in dark, teal in light. */
  signalB: string;
  /** Structure / research / achievements / metal accents. */
  cobalt: string;
  violet: string;
  warm: string;
  silver: string;
}

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const TOKENS = {
  background: "--background",
  node: "--foreground",
  signalA: "--signal",
  signalB: "--signal-2",
  cobalt: "--cobalt",
  violet: "--violet",
  warm: "--warm",
  silver: "--silver",
} as const;
type TokenKey = keyof typeof TOKENS;

function readPalette(fallbackDark: boolean): ScenePalette | null {
  const root = document.documentElement;
  const style = getComputedStyle(root);
  const out: Partial<Record<TokenKey, string>> = {};
  for (const [field, token] of Object.entries(TOKENS) as [TokenKey, string][]) {
    const value = style.getPropertyValue(token).trim();
    if (!HEX.test(value)) return null;
    out[field] = value;
  }
  const dark = root.classList.contains("dark") || (!root.classList.contains("light") && fallbackDark);
  return { dark, ...(out as Record<TokenKey, string>) };
}

function samePalette(a: ScenePalette | null, b: ScenePalette | null) {
  if (a === b) return true;
  if (!a || !b || a.dark !== b.dark) return false;
  return (Object.keys(TOKENS) as TokenKey[]).every((k) => a[k] === b[k]);
}

/**
 * Returns the current palette, or null until it has been read on the client.
 * Re-reads after `resolvedTheme` changes (on the next frame, once next-themes has
 * applied the class) and whenever the <html> class changes.
 */
export function useScenePalette(): ScenePalette | null {
  const { resolvedTheme } = useTheme();
  const [palette, setPalette] = useState<ScenePalette | null>(null);

  useEffect(() => {
    const fallbackDark = resolvedTheme !== "light";
    let raf = 0;
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const next = readPalette(fallbackDark);
        if (next) setPalette((prev) => (samePalette(prev, next) ? prev : next));
      });
    };
    schedule();
    const observer = new MutationObserver(schedule);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [resolvedTheme]);

  return palette;
}
