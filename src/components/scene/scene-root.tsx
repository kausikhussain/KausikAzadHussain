"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { siteArtwork } from "@/content";
import { useCapabilities } from "@/lib/hooks/use-capabilities";
import { cn } from "@/lib/utils";
import { SceneErrorBoundary } from "./scene-error-boundary";
import { useCanvasLive } from "./scene-store";
import { StaticMonolith } from "./static-monolith";

/** The WebGL bundle (three + R3F + drei + postprocessing) is split out and only fetched once we decide to run it. */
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

/** Soft edge vignette. Theme-aware via tokens. */
const VIGNETTE = {
  background:
    "radial-gradient(130% 100% at 62% 46%, transparent 58%, color-mix(in oklab, var(--background) 70%, transparent) 100%)",
} as const;

const POSTER = siteArtwork["hero-poster"];
const POSTER_MOBILE = siteArtwork["hero-poster-mobile"];

/**
 * The rendered hero poster (when the asset pipeline has produced one), art-directed:
 * the sculpture sits right of centre on wide screens and centred, lower, on phones.
 * Otherwise the static SVG Monolith (same structure and camera as the first WebGL frame).
 */
function StaticLayer({ isHome }: { isHome: boolean }) {
  if (!POSTER) return <StaticMonolith variant={isHome ? "home" : "ambient"} />;
  return (
    <>
      <Image
        src={POSTER.src}
        alt=""
        fill
        preload={isHome}
        sizes="100vw"
        placeholder={POSTER.blurDataURL ? "blur" : "empty"}
        blurDataURL={POSTER.blurDataURL}
        className={cn("object-cover object-[68%_50%]", POSTER_MOBILE && "max-md:hidden")}
      />
      {POSTER_MOBILE ? (
        <Image
          src={POSTER_MOBILE.src}
          alt=""
          fill
          sizes="100vw"
          placeholder={POSTER_MOBILE.blurDataURL ? "blur" : "empty"}
          blurDataURL={POSTER_MOBILE.blurDataURL}
          className="object-cover object-[50%_60%] md:hidden"
        />
      ) : null}
    </>
  );
}

/**
 * Site-wide background layer: the Monolith Observatory.
 *
 * - Always server-renders a static layer (rendered poster, or the static SVG Monolith),
 *   so there is no layout shift and nothing waits on WebGL. Reduced-motion, low-power and
 *   no-WebGL visitors keep it.
 * - When the device allows 3D, mounts the WebGL canvas after first paint + idle and
 *   crossfades to it. Any WebGL failure falls back to the static layer.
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
  // Static layer: full presence behind the hero, ~28% behind content. The live canvas dims
  // itself through the scroll choreography.
  const staticOpacity = showCanvas ? 0 : behindContent ? 0.28 : 1;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background select-none">
      <div
        className="absolute inset-0 transition-[opacity,visibility] duration-700 ease-out-expo"
        style={{
          opacity: staticOpacity,
          visibility: showCanvas ? "hidden" : "visible",
          // When the canvas takes over: start fading shortly after it, then hide.
          transitionDelay: showCanvas ? "0.2s, 0.9s" : "0s",
        }}
      >
        <StaticLayer isHome={isHome} />
      </div>

      {mount ? (
        <div
          className={cn(
            "absolute inset-0 transition-opacity duration-[1200ms] ease-out-expo",
            showCanvas ? "opacity-100" : "opacity-0",
          )}
        >
          <SceneErrorBoundary onError={onFailure}>
            <SceneCanvas compact={caps.compact} isHome={isHome} routeKey={pathname} onFailure={onFailure} />
          </SceneErrorBoundary>
        </div>
      ) : null}

      {/* Content mask: once text sections are on screen the scene recedes behind a scrim, so body
          copy never sits on bright structure. Phones get an even veil; wider screens keep the
          right-hand margin open for the distant sculpture. Never relied on for contrast: text
          above already meets AA on the plain background. */}
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-700 ease-out-expo",
          "bg-background/72 md:bg-transparent md:bg-linear-to-r md:from-background/95 md:from-25% md:via-background/78 md:via-58% md:to-background/20",
          behindContent ? "opacity-100" : "opacity-0",
        )}
      />
      <div className="absolute inset-0" style={VIGNETTE} />
    </div>
  );
}
