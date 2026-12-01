"use client";

/**
 * The one WebGL canvas of the site. Loaded lazily (see scene-root.tsx), so
 * three.js, React Three Fiber, drei and postprocessing never sit on the critical path.
 *
 * Rendering is on demand: a small driver invalidates once per animation frame
 * while anything moves, and every other frame once the scene has settled behind
 * content. Nothing renders while the tab is hidden.
 *
 * Quality tiers (stepped down by drei's PerformanceMonitor, and back up):
 *   3 — bloom + vignette + filmic tone mapping, full particles, full DPR
 *   2 — no post-processing (compact screens start here)
 *   1 — half the particle field
 *   0 — DPR 1
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode, type BloomEffect } from "postprocessing";
import { ACESFilmicToneMapping, type WebGLRenderer } from "three";
import { featuredProjects } from "@/content";
import { Monolith, type SceneRuntime } from "./monolith";
import { CAMERA_FOV, SCENE_STATES } from "./choreography";
import { setCanvasLive } from "./scene-store";
import { useScenePalette } from "./use-scene-palette";
import { useScrollChoreography } from "./use-scroll-choreography";

/** Featured-project accents (from content) light the projects chamber. */
const ACCENTS = featuredProjects.map((p) => p.accent);

export interface SceneCanvasProps {
  compact: boolean;
  isHome: boolean;
  routeKey: string;
  /** WebGL became unusable (context lost, shader failure): switch to the static poster. */
  onFailure: () => void;
}

/* ------------------------------------------------------------------------ */

function subscribeVisibility(callback: () => void) {
  document.addEventListener("visibilitychange", callback);
  return () => document.removeEventListener("visibilitychange", callback);
}

/** Pauses the render loop entirely while the tab is hidden. */
function useDocumentHidden() {
  return useSyncExternalStore(
    subscribeVisibility,
    () => document.hidden,
    () => false,
  );
}

const noopSubscribe = () => () => {};
/** `?scene=max` pins the top quality tier (visual QA on slow/software GPUs). */
function usePinnedQuality() {
  return useSyncExternalStore(
    noopSubscribe,
    () => new URLSearchParams(window.location.search).get("scene") === "max",
    () => false,
  );
}

/** Invalidates the on-demand canvas: every frame while moving, every other frame once settled. */
function FrameDriver({ runtime }: { runtime: RefObject<SceneRuntime> }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let raf = 0;
    let n = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      n++;
      if (runtime.current.settled && n % 2 === 1) return;
      invalidate();
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [invalidate, runtime]);
  return null;
}

/** Flags the shared store once a frame has actually been drawn; clears it on unmount. */
function LiveSignal() {
  const drawn = useRef(false);
  useFrame(() => {
    if (drawn.current) return;
    drawn.current = true;
    setCanvasLive(true);
  });
  useEffect(() => () => setCanvasLive(false), []);
  return null;
}

/** Selective bloom (only HDR emissives cross the threshold), vignette and filmic tone mapping, at half-res bloom. */
function Post({ runtime }: { runtime: RefObject<SceneRuntime> }) {
  const bloomRef = useRef<BloomEffect | null>(null);
  useFrame(() => {
    if (bloomRef.current) bloomRef.current.intensity = 1.25 * runtime.current.state.bloom;
  });
  return (
    <EffectComposer multisampling={4}>
      <Bloom
        ref={bloomRef}
        mipmapBlur
        luminanceThreshold={0.85}
        luminanceSmoothing={0.2}
        intensity={1.2}
        radius={0.72}
        resolutionScale={0.5}
      />
      <Vignette offset={0.28} darkness={0.6} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}

/* ------------------------------------------------------------------------ */

export default function SceneCanvas({ compact, isHome, routeKey, onFailure }: SceneCanvasProps) {
  const layout = compact ? "narrow" : "wide";
  const hidden = useDocumentHidden();
  const palette = useScenePalette();
  const scrollRef = useScrollChoreography(isHome, routeKey);
  const runtime = useRef<SceneRuntime>({ state: { ...SCENE_STATES.hero }, settled: false });

  const pinned = usePinnedQuality();
  const maxTier = compact ? 2 : 3;
  const [tier, setTier] = useState(3);
  const level = pinned ? maxTier : Math.min(tier, maxTier);
  const post = level >= 3 && (palette?.dark ?? true);
  const particleFraction = level >= 2 ? 1 : 0.5;
  const deviceDpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  const dpr = level === 0 ? 1 : Math.min(deviceDpr, compact ? 1.5 : 1.75);

  // Keep the latest failure handler without re-creating the renderer hooks.
  const failRef = useRef(onFailure);
  useEffect(() => {
    failRef.current = onFailure;
  }, [onFailure]);

  const updateRuntime = useCallback((state: (typeof SCENE_STATES)["hero"], settled: boolean) => {
    runtime.current.state = state;
    runtime.current.settled = settled;
  }, []);

  const onCreated = ({ gl }: { gl: WebGLRenderer }) => {
    gl.toneMapping = ACESFilmicToneMapping;
    gl.debug.onShaderError = () => {
      if (process.env.NODE_ENV !== "production") console.warn("[scene] shader failed to compile; using the static poster.");
      failRef.current();
    };
    gl.domElement.addEventListener(
      "webglcontextlost",
      (event) => {
        event.preventDefault();
        failRef.current();
      },
      { once: true },
    );
  };

  return (
    <Canvas
      eventSource={document.body}
      eventPrefix="client"
      frameloop={hidden ? "never" : "demand"}
      dpr={dpr}
      gl={{ antialias: true, powerPreference: "high-performance", alpha: false, stencil: false }}
      camera={{ fov: CAMERA_FOV, position: [0, 0, 14], near: 0.1, far: 120 }}
      onCreated={onCreated}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      <PerformanceMonitor
        flipflops={3}
        onDecline={() => {
          // Settled frames run at half rate on purpose: that is not a performance problem.
          if (runtime.current.settled || pinned) return;
          setTier((t) => Math.max(0, t - 1));
        }}
        onIncline={() => setTier((t) => Math.min(3, t + 1))}
        onFallback={() => {
          if (!pinned) setTier(0);
        }}
      >
        <Monolith
          layout={layout}
          palette={palette}
          isHome={isHome}
          particleFraction={particleFraction}
          accents={ACCENTS}
          scrollRef={scrollRef}
          onRuntime={updateRuntime}
        />
      </PerformanceMonitor>
      {post ? <Post runtime={runtime} /> : null}
      <FrameDriver runtime={runtime} />
      <LiveSignal />
    </Canvas>
  );
}
