"use client";

/**
 * The one WebGL canvas of the site. Loaded lazily (see scene-root.tsx), so
 * three.js, React Three Fiber and drei never sit on the critical path.
 *
 * Render order per frame:
 *   priority 1 — MainPass draws the neural lattice over the whole canvas
 *   priority 2 — drei <View>s (the skill constellation) draw into their own
 *                scissored rectangles, tracked from DOM placeholders
 * Because a positive-priority frame callback exists, R3F's automatic render is
 * off; MainPass replaces it and also resets the viewport the Views leave behind.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerformanceMonitor, View } from "@react-three/drei";
import { PerspectiveCamera, type WebGLRenderer } from "three";
import { featuredProjects } from "@/content";
import { NeuralLattice } from "./neural-lattice";
import { CLUSTER_COUNT } from "./lattice-geometry";
import { CAMERA_FOV, CAMERA_Z, MAIN_PASS_PRIORITY } from "./framing";
import { setCanvasLive } from "./scene-store";
import { useScenePalette } from "./use-scene-palette";
import { useScrollChoreography } from "./use-scroll-choreography";

/** Featured-project accents (from content) tint the four "projects" clusters. */
const ACCENTS = featuredProjects.slice(0, CLUSTER_COUNT).map((p) => p.accent);

/** Lattice budget per layout. Density is further capped by the performance monitor. */
const BUDGET = {
  wide: { nodes: 900, pulses: 160, maxDpr: 1.75 },
  narrow: { nodes: 350, pulses: 70, maxDpr: 1 },
} as const;

export interface SceneCanvasProps {
  compact: boolean;
  isHome: boolean;
  routeKey: string;
  /** WebGL became unusable (context lost, shader failure): switch to the static lattice. */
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

/**
 * Draws the main scene full-frame (see file header).
 * It also re-asserts the main camera's aspect: drei's View clears its rectangle on
 * mount using the camera it captured before the constellation's own camera took
 * over, which would otherwise leave the main camera with the panel's aspect and
 * stretch the whole lattice horizontally.
 */
function MainPass() {
  useFrame(({ gl, scene, camera, size }) => {
    const aspect = size.width / Math.max(1, size.height);
    if (camera instanceof PerspectiveCamera && Math.abs(camera.aspect - aspect) > 1e-4) {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    }
    gl.setScissorTest(false);
    gl.setViewport(0, 0, size.width, size.height);
    gl.autoClear = true;
    gl.render(scene, camera);
  }, MAIN_PASS_PRIORITY);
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

/* ------------------------------------------------------------------------ */

export default function SceneCanvas({ compact, isHome, routeKey, onFailure }: SceneCanvasProps) {
  const layout = compact ? "narrow" : "wide";
  const budget = BUDGET[layout];
  const hidden = useDocumentHidden();
  const palette = useScenePalette();
  const scrollRef = useScrollChoreography(isHome, routeKey);

  // 0..1 quality from drei's PerformanceMonitor: steps DPR and node density down (and back up).
  const [quality, setQuality] = useState(1);
  const deviceDpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  const dpr = Math.max(1, Math.min(deviceDpr, 1 + (budget.maxDpr - 1) * quality));
  const densityCap = 0.55 + 0.45 * quality;

  // Keep the latest failure handler without re-creating the renderer hooks.
  const failRef = useRef(onFailure);
  useEffect(() => {
    failRef.current = onFailure;
  }, [onFailure]);

  const onCreated = ({ gl }: { gl: WebGLRenderer }) => {
    gl.setClearColor(0x000000, 0);
    gl.debug.onShaderError = () => {
      if (process.env.NODE_ENV !== "production") console.warn("[scene] shader failed to compile; using the static lattice.");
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
      // Events come from the page itself so drei Views receive the pointer while
      // the canvas stays pointer-events: none and never blocks the content above it.
      eventSource={document.body}
      eventPrefix="client"
      frameloop={hidden ? "never" : "always"}
      dpr={dpr}
      gl={{ antialias: false, powerPreference: "high-performance", alpha: true }}
      camera={{ fov: CAMERA_FOV, position: [0, 0, CAMERA_Z], near: 0.1, far: 80 }}
      onCreated={onCreated}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      <PerformanceMonitor
        factor={1}
        step={0.25}
        flipflops={4}
        onChange={({ factor }) => setQuality(Math.round(factor * 4) / 4)}
        onFallback={() => setQuality(0)}
      >
        <NeuralLattice
          layout={layout}
          nodeCount={budget.nodes}
          pulseCount={budget.pulses}
          accents={ACCENTS}
          palette={palette}
          isHome={isHome}
          densityCap={densityCap}
          scrollRef={scrollRef}
        />
      </PerformanceMonitor>
      <MainPass />
      <LiveSignal />
      <View.Port />
    </Canvas>
  );
}
