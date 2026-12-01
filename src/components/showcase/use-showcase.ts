"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore, type RefObject } from "react";
import { gsap, ScrollTrigger, useSmoothScroll } from "@/components/motion/smooth-scroll";

/**
 * When the showcase runs as a pinned horizontal story. Everything else (phones, tablets in
 * portrait, short laptop windows, reduced motion) gets the stacked vertical layout.
 */
export const HORIZONTAL_QUERY =
  "(min-width: 1024px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)";
const MOTION_QUERY = "(prefers-reduced-motion: no-preference)";

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(HORIZONTAL_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/**
 * Hydration-safe layout mode: the server and the first client render are always "stacked",
 * then the client switches to horizontal when the query matches (the section sits far
 * below the fold, so the switch is never seen).
 */
export function useHorizontalShowcase(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(HORIZONTAL_QUERY).matches,
    () => false,
  );
}

interface ShowcaseRefs {
  rootRef: RefObject<HTMLElement | null>;
  stageRef: RefObject<HTMLDivElement | null>;
  trackRef: RefObject<HTMLDivElement | null>;
  horizontal: boolean;
}

/**
 * Scroll choreography for the showcase.
 *
 * Horizontal: pins the stage and scrubs the track sideways. Pin length maps one stage width
 * of travel to one viewport height of scroll (≈ panels × 100vh). `[data-depth]` layers drift
 * against the track for parallax, a progress HUD is updated imperatively (no per-frame React
 * state), and keyboard focus inside a panel scrolls the page to the scroll position that
 * shows it.
 * Stacked + motion allowed: gentle vertical parallax on the same `[data-depth]` layers.
 * Reduced motion: nothing runs.
 *
 * Returns `goTo(panelIndex)` for the HUD buttons.
 */
export function useShowcaseScroll({ rootRef, stageRef, trackRef, horizontal }: ShowcaseRefs) {
  const { scrollTo } = useSmoothScroll();
  const nav = useRef<(i: number) => void>(() => {});

  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const track = trackRef.current;
    if (!root || !stage || !track) return;

    const panels = () => Array.from(track.children).filter((el): el is HTMLElement => el instanceof HTMLElement && el.hasAttribute("data-panel"));
    const stackedNav = (i: number) => {
      const panel = panels()[i];
      if (panel) scrollTo(panel, { offset: -8 });
    };
    nav.current = stackedNav;

    const mm = gsap.matchMedia();
    mm.add({ h: HORIZONTAL_QUERY, motion: MOTION_QUERY }, (context) => {
      const { h, motion } = (context.conditions ?? {}) as { h?: boolean; motion?: boolean };

      /* ------------------------------ Horizontal ------------------------------ */
      if (h && horizontal) {
        const width = () => Math.max(1, stage.clientWidth);
        const setWidth = () => root.style.setProperty("--sw", `${width()}px`);
        setWidth();
        const distance = () => Math.max(0, track.scrollWidth - width());

        const ticks = Array.from(root.querySelectorAll<HTMLElement>("[data-progress-tick]"));
        const bar = root.querySelector<HTMLElement>("[data-progress-bar]");
        const label = root.querySelector<HTMLElement>("[data-progress-label]");
        let offsets: number[] = [];
        let active = -1;
        const measure = () => {
          offsets = panels().map((p) => p.offsetLeft);
        };
        const update = (progress: number) => {
          if (bar) bar.style.transform = `scaleX(${progress.toFixed(4)})`;
          const centre = progress * distance() + width() * 0.5;
          let idx = 0;
          offsets.forEach((left, i) => {
            if (left <= centre) idx = i;
          });
          if (idx === active) return;
          active = idx;
          for (const t of ticks) {
            const on = Number(t.dataset.progressTick) === idx;
            t.dataset.active = on ? "true" : "false";
            if (on) t.setAttribute("aria-current", "step");
            else t.removeAttribute("aria-current");
          }
          if (label) label.textContent = panels()[idx]?.dataset.panelLabel ?? "";
        };

        const tween = gsap.to(track, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: stage,
            pin: true,
            start: "top top",
            end: () => `+=${Math.round(distance() * (window.innerHeight / width()))}`,
            scrub: 0.8,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onRefreshInit: setWidth,
            onRefresh: (self) => {
              measure();
              active = -1;
              update(self.progress);
            },
            onUpdate: (self) => update(self.progress),
          },
        });
        measure();
        update(0);

        // Depth parallax: each layer drifts against the track while its panel crosses the stage.
        for (const panel of panels()) {
          for (const el of Array.from(panel.querySelectorAll<HTMLElement>("[data-depth]"))) {
            const d = Number(el.dataset.depth) || 0;
            if (!d) continue;
            gsap.fromTo(
              el,
              { x: () => d * width() * 0.16 },
              {
                x: () => -d * width() * 0.16,
                ease: "none",
                scrollTrigger: {
                  trigger: panel,
                  containerAnimation: tween,
                  start: "left right",
                  end: "right left",
                  scrub: true,
                  invalidateOnRefresh: true,
                },
              },
            );
          }
        }

        /** Page scroll position at which the track has travelled `x` px. */
        const scrollFor = (x: number) => {
          const st = tween.scrollTrigger;
          const d = distance();
          if (!st || !d) return null;
          return st.start + gsap.utils.clamp(0, 1, x / d) * (st.end - st.start);
        };

        nav.current = (i: number) => {
          const panel = panels()[i];
          const y = panel ? scrollFor(panel.offsetLeft) : null;
          if (y !== null) scrollTo(y);
        };

        // Keyboard: bring the panel holding the focused element into view.
        const onFocusIn = (e: FocusEvent) => {
          // A focused descendant must never scroll the clipped stage itself.
          stage.scrollLeft = 0;
          const target = e.target as HTMLElement | null;
          const panel = target?.closest<HTMLElement>("[data-panel]");
          const st = tween.scrollTrigger;
          if (!target || !panel || !st) return;
          const view = width();
          const trackLeft = track.getBoundingClientRect().left;
          const r = target.getBoundingClientRect();
          const elLeft = r.left - trackLeft;
          const elRight = r.right - trackLeft;
          const current = st.progress * distance();
          if (elLeft >= current && elRight <= current + view) return; // already on stage
          let x = panel.offsetLeft;
          if (elRight > x + view) x = Math.min(panel.offsetLeft + panel.offsetWidth - view, elRight - view + 64);
          const y = scrollFor(x);
          if (y !== null) scrollTo(y);
        };
        track.addEventListener("focusin", onFocusIn);

        // The pin spacer changes the height of everything below: re-measure once laid out.
        const raf = requestAnimationFrame(() => ScrollTrigger.refresh());

        return () => {
          cancelAnimationFrame(raf);
          track.removeEventListener("focusin", onFocusIn);
          root.style.removeProperty("--sw");
          nav.current = stackedNav;
        };
      }

      /* ------------------------- Stacked, motion allowed ------------------------ */
      if (motion && !horizontal) {
        for (const el of Array.from(root.querySelectorAll<HTMLElement>("[data-depth]"))) {
          const d = Number(el.dataset.depth) || 0;
          if (!d) continue;
          gsap.fromTo(
            el,
            { y: d * 90 },
            {
              y: -d * 90,
              ease: "none",
              scrollTrigger: {
                trigger: el.closest("[data-panel]") ?? el,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            },
          );
        }
      }
      return undefined;
    });

    return () => mm.revert();
  }, [rootRef, stageRef, trackRef, horizontal, scrollTo]);

  return useCallback((i: number) => nav.current(i), []);
}
