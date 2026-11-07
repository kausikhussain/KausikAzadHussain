"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCapabilities } from "@/lib/hooks/use-capabilities";
import { cn } from "@/lib/utils";
import { SceneErrorBoundary } from "./scene-error-boundary";
import { useCanvasLive } from "./scene-store";
import { StaticLattice } from "./static-lattice";

/** The WebGL bundle (three + R3F + drei) is split out and only fetched once we decide to run it. */
const loadSceneCanvas = () => import("./scene-canvas");
const SceneCanvas = dynamic(loadSceneCanvas, { ssr: false, loading: () => null });

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

/**
 * True once the page has painted and the main thread is idle (or 700 ms passed),
 * so the 3D scene never competes with the hero's first paint, yet arrives promptly.
 * The WebGL chunk starts downloading immediately, in parallel with that wait.
 */
function useIdleGate(enabled: boolean): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!enabled || open) return;
    void loadSceneCanvas().catch(() => {
      // A failed prefetch is retried (and caught by the error boundary) on mount.
    });
    const w = window as IdleWindow;
    let idle = 0;
    let timer = 0;
    // Two frames ≈ after the first paint has been presented.
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => {
        if (w.requestIdleCallback) idle = w.requestIdleCallback(() => setOpen(true), { timeout: 700 });
        else timer = window.setTimeout(() => setOpen(true), 120);
      });
    });
    return () => {
      cancelAnimationFrame(raf);
      if (idle && w.cancelIdleCallback) w.cancelIdleCallback(idle);
      window.clearTimeout(timer);
    };
  }, [enabled, open]);
  return enabled && open;
}

function subscribeScroll(callback: () => void) {
  window.addEventListener("scroll", callback, { passive: true });
  window.addEventListener("resize", callback);
  return () => {
    window.removeEventListener("scroll", callback);
    window.removeEventListener("resize", callback);
  };
}

/** Has the reader scrolled past most of the first screen? (Server: no.) */
function usePastFirstScreen(): boolean {
  return useSyncExternalStore(
    subscribeScroll,
    () => window.scrollY > window.innerHeight * 0.55,
    () => false,
  );
}

/**
 * Is the Expertise section the one being read? Its skill constellation is drawn by this
 * canvas behind a translucent panel in the right-hand column, so the content scrim must
 * lift there or it would veil the constellation unevenly.
 */
function useExpertiseInView(enabled: boolean): boolean {
  return useSyncExternalStore(
    subscribeScroll,
    () => {
      if (!enabled) return false;
      const el = document.getElementById("expertise");
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      return rect.top < window.innerHeight * 0.7 && rect.bottom > window.innerHeight * 0.3;
    },
    () => false,
  );
}

/** Soft edge vignette (kept clear of the hero viewfinder on the right). Theme-aware via tokens. */
const VIGNETTE = {
  background:
    "radial-gradient(135% 100% at 60% 48%, transparent 60%, color-mix(in oklab, var(--background) 65%, transparent) 100%)",
} as const;

/**
 * Site-wide background layer: the neural lattice.
 *
 * - Always server-renders the static SVG lattice (same composition as the first 3D frame),
 *   so there is no layout shift and nothing waits on WebGL.
 * - When the device allows 3D, mounts the WebGL canvas after first paint + idle and
 *   crossfades to it. Any WebGL failure falls back to the static lattice.
 * - Decorative and inert: aria-hidden, pointer-events: none, painted beneath all content.
 */
export function SceneRoot() {
  const caps = useCapabilities();
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [failed, setFailed] = useState(false);
  const onFailure = useCallback(() => setFailed(true), []);

  const want3D = caps.ready && caps.allow3D && !failed;
  const mount = useIdleGate(want3D);
  const live = useCanvasLive();
  const showCanvas = mount && live;

  // Behind content (past the hero, or any other route) the layer is ambience only.
  const past = usePastFirstScreen();
  const behindContent = !isHome || past;
  const constellationInView = useExpertiseInView(isHome && showCanvas && !caps.compact);
  const scrim = behindContent && !constellationInView;
  // Static fallback: full presence behind the hero, ~30% behind content (an instant change
  // with reduced motion). The live canvas dims itself through the scroll choreography.
  const staticOpacity = showCanvas ? 0 : behindContent ? 0.3 : 1;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none">
      <div
        className="absolute inset-0 transition-[opacity,visibility] duration-700 ease-out-expo"
        style={{
          opacity: staticOpacity,
          visibility: showCanvas ? "hidden" : "visible",
          // When the canvas takes over: start fading shortly after it, then hide.
          transitionDelay: showCanvas ? "0.2s, 0.9s" : "0s",
        }}
      >
        <StaticLattice variant={isHome ? "home" : "ambient"} />
      </div>

      {mount ? (
        <div
          className={cn(
            "absolute inset-0 transition-opacity duration-[800ms] ease-out-expo",
            showCanvas ? "opacity-100" : "opacity-0",
          )}
        >
          <SceneErrorBoundary onError={onFailure}>
            <SceneCanvas compact={caps.compact} isHome={isHome} routeKey={pathname} onFailure={onFailure} />
          </SceneErrorBoundary>
        </div>
      ) : null}

      {/* Content scrim: once text sections are on screen, the content column is masked so body
          copy never sits on lattice strokes. Phones (lattice centred) get an even veil; wider
          screens keep only the right-hand margin open. Never relied on for contrast: the text
          above already meets AA on the plain background. */}
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-700 ease-out-expo",
          "bg-background/60 md:bg-transparent md:bg-linear-to-r md:from-background md:from-30% md:via-background/80 md:via-55% md:to-transparent md:to-90%",
          scrim ? "opacity-100" : "opacity-0",
        )}
      />
      <div className="absolute inset-0" style={VIGNETTE} />
    </div>
  );
}
