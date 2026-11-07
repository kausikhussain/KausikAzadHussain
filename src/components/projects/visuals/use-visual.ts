"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { useInView } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";

/** Anything that would make our buttons "interactive content inside interactive content". */
const INTERACTIVE_ANCESTOR = "a[href], button, [role='link'], [role='button']";

export interface VisualRuntime {
  /** Callback ref for the visual's root element. */
  rootRef: (node: HTMLDivElement | null) => void;
  /** Ref for the visual's single <svg>; its SMIL loops are paused with the visual. */
  svgRef: RefObject<SVGSVGElement | null>;
  /** User prefers reduced motion: render one meaningful static frame. */
  reduce: boolean;
  /** On screen and motion allowed: timelines and SMIL loops run. */
  playing: boolean;
  /** Buttons / tooltips allowed (prop, and not nested inside a link or button). */
  interactive: boolean;
  /** Root is portrait-ish (only measured when `tallBelow` is passed). */
  tall: boolean;
}

/**
 * Shared runtime for every project visual:
 *  - pauses all motion while the visual is off screen (`useInView`) and under reduced motion;
 *  - pauses / resumes the SVG's SMIL timeline (`pauseAnimations`) in step with that;
 *  - downgrades to a non-interactive render when placed inside a link or button
 *    (defensive: callers inside link cards should also pass `interactive={false}`);
 *  - optionally reports a portrait aspect so a visual can switch to a stacked layout.
 */
export function useVisualRuntime(interactiveProp = true, tallBelow?: number): VisualRuntime {
  const elRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [nested, setNested] = useState(false);
  const [tall, setTall] = useState(false);

  const rootRef = useCallback((node: HTMLDivElement | null) => {
    elRef.current = node;
    if (node?.parentElement?.closest(INTERACTIVE_ANCESTOR)) setNested(true);
  }, []);

  const reduce = useReducedMotion() ?? false;
  const inView = useInView(elRef, { amount: 0.15 });
  const playing = inView && !reduce;

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || typeof svg.pauseAnimations !== "function") return;
    if (playing) svg.unpauseAnimations();
    else svg.pauseAnimations();
  }, [playing]);

  useEffect(() => {
    const el = elRef.current;
    if (tallBelow === undefined || !el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (box && box.width > 0 && box.height > 0) setTall(box.width / box.height < tallBelow);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [tallBelow]);

  return { rootRef, svgRef, reduce, playing, interactive: interactiveProp && !nested, tall };
}

type Timing = readonly number[] | { steps: number; duration: (step: number, loop: number) => number };

/**
 * A looping storyboard: advances through its steps (ms each) while `running`,
 * and counts completed loops. Stops in place when paused.
 * Pass an array of durations, or `{ steps, duration(step, loop) }` when a step's
 * length depends on state (e.g. waiting for a timeout).
 */
export function useSequence(timing: Timing, running: boolean) {
  const [pos, setPos] = useState({ step: 0, loop: 0 });
  const list = Array.isArray(timing) ? (timing as readonly number[]) : null;
  const n = list ? list.length : (timing as Exclude<Timing, readonly number[]>).steps;
  const step = pos.step % n;
  const delay = list ? list[step] : (timing as Exclude<Timing, readonly number[]>).duration(step, pos.loop);

  useEffect(() => {
    if (!running) return;
    const id = window.setTimeout(() => {
      setPos((p) => {
        const next = (p.step % n) + 1;
        return next >= n ? { step: 0, loop: p.loop + 1 } : { step: next, loop: p.loop };
      });
    }, delay);
    return () => window.clearTimeout(id);
  }, [running, delay, n, pos]);

  /** Jump back to the first step and start a new loop. */
  const restart = useCallback(() => setPos((p) => ({ step: 0, loop: p.loop + 1 })), []);

  return { step, loop: pos.loop, restart };
}
