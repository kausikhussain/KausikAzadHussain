"use client";

import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "lenis/dist/lenis.css";

/**
 * Site-wide scroll engine: Lenis inertia scrolling driven by GSAP's ticker, with
 * ScrollTrigger kept in sync. This is the ONLY scroll controller on the site.
 *
 * Accessibility / no-hijack rules:
 *  - Disabled entirely (native scroll) for `prefers-reduced-motion` and touch-first devices.
 *  - Short, gentle smoothing (lerp 0.11): it never changes *where* the user lands, only easing.
 *  - Nested scrollers (KAI, code blocks, diagrams) are excluded via `data-lenis-prevent` or
 *    `allowNestedScroll`; anchor links are handled by Lenis (`anchors`).
 *
 * Use `useSmoothScroll().scrollTo(target)` for programmatic scrolling so it cooperates with Lenis.
 */

gsap.registerPlugin(ScrollTrigger);

interface SmoothScrollApi {
  /** Scroll to an element, a selector/#id, or a y offset. Honours reduced motion. */
  scrollTo(target: string | HTMLElement | number, opts?: { offset?: number; immediate?: boolean }): void;
}

const Ctx = createContext<SmoothScrollApi>({
  scrollTo: (target, opts) => nativeScrollTo(target, opts),
});

function nativeScrollTo(target: string | HTMLElement | number, opts?: { offset?: number; immediate?: boolean }) {
  const offset = opts?.offset ?? 0;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const behavior: ScrollBehavior = opts?.immediate || reduce ? "auto" : "smooth";
  if (typeof target === "number") return window.scrollTo({ top: target + offset, behavior });
  const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY + offset;
  window.scrollTo({ top, behavior });
}

export function SmoothScroll({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarse = window.matchMedia("(pointer: coarse)");
    let tick: ((time: number) => void) | null = null;

    const start = () => {
      if (lenisRef.current || reduce.matches || coarse.matches) return;
      const lenis = new Lenis({
        autoRaf: false,
        lerp: 0.11,
        smoothWheel: true,
        anchors: { offset: -72 },
        allowNestedScroll: true,
        stopInertiaOnNavigate: true,
      });
      lenis.on("scroll", ScrollTrigger.update);
      tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      lenisRef.current = lenis;
    };
    const stop = () => {
      if (tick) gsap.ticker.remove(tick);
      tick = null;
      lenisRef.current?.destroy();
      lenisRef.current = null;
    };
    const sync = () => (reduce.matches || coarse.matches ? stop() : start());

    sync();
    reduce.addEventListener("change", sync);
    coarse.addEventListener("change", sync);
    return () => {
      reduce.removeEventListener("change", sync);
      coarse.removeEventListener("change", sync);
      stop();
    };
  }, []);

  const scrollTo = useCallback<SmoothScrollApi["scrollTo"]>((target, opts) => {
    const lenis = lenisRef.current;
    if (!lenis) return nativeScrollTo(target, opts);
    lenis.scrollTo(target, { offset: opts?.offset ?? 0, immediate: opts?.immediate });
  }, []);

  return <Ctx.Provider value={{ scrollTo }}>{children}</Ctx.Provider>;
}

export function useSmoothScroll(): SmoothScrollApi {
  return useContext(Ctx);
}

export { gsap, ScrollTrigger };
