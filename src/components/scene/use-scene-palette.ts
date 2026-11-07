"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

/**
 * Scene colours, read from the design tokens in globals.css (never hard-coded),
 * so the WebGL scene follows the theme exactly like the DOM does.
 */
export interface ScenePalette {
  dark: boolean;
  /** --foreground: ivory in dark, ink in light. */
  node: string;
  /** --signal: cyan in dark, deep blue in light. */
  signalA: string;
  /** --signal-2: electric blue in dark, teal in light. */
  signalB: string;
}

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function readToken(style: CSSStyleDeclaration, name: string): string | null {
  const value = style.getPropertyValue(name).trim();
  return HEX.test(value) ? value : null;
}

function readPalette(fallbackDark: boolean): ScenePalette | null {
  const root = document.documentElement;
  const style = getComputedStyle(root);
  const node = readToken(style, "--foreground");
  const signalA = readToken(style, "--signal");
  const signalB = readToken(style, "--signal-2");
  if (!node || !signalA || !signalB) return null;
  const dark = root.classList.contains("dark") || (!root.classList.contains("light") && fallbackDark);
  return { dark, node, signalA, signalB };
}

function samePalette(a: ScenePalette | null, b: ScenePalette | null) {
  return (
    a === b ||
    (a !== null &&
      b !== null &&
      a.dark === b.dark &&
      a.node === b.node &&
      a.signalA === b.signalA &&
      a.signalB === b.signalB)
  );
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
