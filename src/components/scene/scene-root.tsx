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
const SceneCanvas = dynamic(() => import("./scene-canvas"), { ssr: false, loading: () => null });

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

/**
 * True once the page has painted and the main thread is idle (or 1.8 s passed),
 * so the 3D scene never competes with the hero's first paint or entrance.
 */
function useIdleGate(enabled: boolean): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!enabled || open) return;
    const w = window as IdleWindow;
    let idle = 0;
    let timer = 0;
    // Two frames ≈ after the first paint has been presented.
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => {
        if (w.requestIdleCallback) idle = w.requestIdleCallback(() => setOpen(true), { timeout: 1800 });
        else timer = window.setTimeout(() => setOpen(true), 300);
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

/** Edge vignette so type at the viewport edges never sits on bright nodes. Theme-aware via tokens. */
const VIGNETTE = {
  background:
    "radial-gradient(130% 95% at 55% 45%, transparent 52%, color-mix(in oklab, var(--background) 78%, transparent) 100%)",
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

  // Static fallback on the home page: full presence behind the hero, then it steps back
  // so long-form sections read against a quiet field (an instant change with reduced motion).
  const past = usePastFirstScreen();
  const staticOpacity = showCanvas ? 0 : isHome && !past ? 1 : 0.38;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none">
      <div
        className="absolute inset-0 transition-[opacity,visibility] duration-1000 ease-out-expo"
        style={{ opacity: staticOpacity, visibility: showCanvas ? "hidden" : "visible", transitionDelay: showCanvas ? "0s, 1s" : "0s" }}
      >
        <StaticLattice variant={isHome ? "home" : "ambient"} />
      </div>

      {mount ? (
        <div
          className={cn(
            "absolute inset-0 transition-opacity duration-[1400ms] ease-out-expo",
            showCanvas ? "opacity-100" : "opacity-0",
          )}
        >
          <SceneErrorBoundary onError={onFailure}>
            <SceneCanvas compact={caps.compact} isHome={isHome} routeKey={pathname} onFailure={onFailure} />
          </SceneErrorBoundary>
        </div>
      ) : null}

      <div className="absolute inset-0" style={VIGNETTE} />
    </div>
  );
}
