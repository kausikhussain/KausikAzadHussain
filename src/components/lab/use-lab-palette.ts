"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

/**
 * Canvas colours for the Lab, read from the design tokens in globals.css so
 * canvas drawings follow the theme exactly like the SVG/DOM around them.
 * Values are whatever CSS colour strings the tokens hold (hex or rgb()).
 */
export interface LabPalette {
  fg: string;
  muted: string;
  signal: string;
  signal2: string;
  warning: string;
  bg: string;
  /** Font-family list for canvas text (Geist Mono via next/font). */
  mono: string;
}

const TOKENS: Record<keyof LabPalette, string> = {
  fg: "--foreground",
  muted: "--muted-foreground",
  signal: "--signal",
  signal2: "--signal-2",
  warning: "--warning",
  bg: "--background",
  mono: "--font-geist-mono",
};

/** Dark-theme values, used only if a token cannot be read (e.g. in tests). */
const FALLBACK: LabPalette = {
  fg: "#ece8df",
  muted: "#9aa1b2",
  signal: "#4cc9ff",
  signal2: "#3d6bff",
  warning: "#f5b84b",
  bg: "#05070d",
  mono: "ui-monospace, monospace",
};

function readPalette(): LabPalette {
  const style = getComputedStyle(document.documentElement);
  const out = { ...FALLBACK };
  for (const key of Object.keys(TOKENS) as (keyof LabPalette)[]) {
    const v = style.getPropertyValue(TOKENS[key]).trim();
    if (v) out[key] = v;
  }
  return out;
}

const same = (a: LabPalette, b: LabPalette) =>
  (Object.keys(TOKENS) as (keyof LabPalette)[]).every((k) => a[k] === b[k]);

/**
 * Returns the current palette (null until read on the client). Re-reads when
 * next-themes' `resolvedTheme` changes (on the next frame, after the class is
 * applied) and whenever the <html> class or style attribute changes.
 */
export function useLabPalette(): LabPalette | null {
  const { resolvedTheme } = useTheme();
  const [palette, setPalette] = useState<LabPalette | null>(null);

  useEffect(() => {
    let raf = 0;
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const next = readPalette();
        setPalette((prev) => (prev && same(prev, next) ? prev : next));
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
