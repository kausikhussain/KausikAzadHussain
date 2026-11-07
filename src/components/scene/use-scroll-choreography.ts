"use client";

import { useEffect, useRef, type RefObject } from "react";
import { SECTION_IDS, sectionBlend, type SceneSectionId } from "./choreography";

export interface ScrollSignal {
  /** Section currently in view. */
  from: SceneSectionId;
  /** Section being blended toward. */
  to: SceneSectionId;
  /** Eased blend weight between `from` and `to`. */
  t: number;
  /** Signed scroll speed in viewport-heights per second (the render loop decays it). */
  velocity: number;
}

/** A line 60% down the viewport decides which section "owns" the scene. */
const PROBE = 0.6;

/**
 * Native-scroll observer for the scene choreography. Never hijacks scrolling:
 * it only reads `window.scrollY` on passive scroll events and writes into a ref
 * that the render loop reads. Section offsets are cached and re-measured on
 * resize and whenever the document's size changes (fonts, images, route changes).
 */
export function useScrollChoreography(enabled: boolean, routeKey: string): RefObject<ScrollSignal> {
  const signal = useRef<ScrollSignal>({ from: "hero", to: "hero", t: 0, velocity: 0 });

  useEffect(() => {
    if (!enabled) return;
    let ids: SceneSectionId[] = [];
    let tops: number[] = [];
    let lastY = window.scrollY;
    let lastTime = performance.now();
    let raf = 0;

    const measure = () => {
      const found: { id: SceneSectionId; top: number }[] = [];
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (el) found.push({ id, top: el.getBoundingClientRect().top + window.scrollY });
      }
      found.sort((a, b) => a.top - b.top);
      ids = found.map((f) => f.id);
      tops = found.map((f) => f.top);
    };

    const update = () => {
      const y = window.scrollY;
      const viewport = Math.max(1, window.innerHeight);
      const blend = sectionBlend(tops, y + viewport * PROBE);
      const current = signal.current;
      current.from = ids[blend.index] ?? "hero";
      current.to = ids[blend.next] ?? current.from;
      current.t = blend.t;

      const now = performance.now();
      const dt = Math.max(8, now - lastTime) / 1000;
      const v = (y - lastY) / viewport / dt;
      current.velocity = Math.max(-6, Math.min(6, v));
      lastY = y;
      lastTime = now;
    };

    const remeasure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        measure();
        update();
      });
    };

    measure();
    update();
    signal.current.velocity = 0;

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", remeasure);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(remeasure) : null;
    observer?.observe(document.body);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", remeasure);
      observer?.disconnect();
    };
  }, [enabled, routeKey]);

  return signal;
}
