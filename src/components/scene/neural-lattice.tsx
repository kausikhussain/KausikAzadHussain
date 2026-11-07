"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { generateLattice, type LatticeLayout } from "./lattice-geometry";
import {
  buildLatticeGeometries,
  createLatticeMaterials,
  createLatticeUniforms,
  disposeGeometries,
  disposeMaterials,
  type LatticeUniforms,
} from "./lattice-buffers";
import {
  SCENE_STATES,
  SCENE_STATE_FIELDS,
  adaptForCompact,
  lerpState,
  type SceneState,
} from "./choreography";
import { HALF_HEIGHT, fitScale } from "./framing";
import type { ScenePalette } from "./use-scene-palette";
import type { ScrollSignal } from "./use-scroll-choreography";

/** Damping speeds per state field (higher = snappier). Formations morph slower than placement. */
const LAMBDA: Record<keyof SceneState, number> = {
  x: 1.8,
  y: 1.8,
  z: 1.6,
  scale: 1.8,
  yaw: 1.5,
  tilt: 1.5,
  sway: 1.2,
  intensity: 2.2,
  edges: 2,
  pulses: 2,
  flow: 1.5,
  cluster: 1.3,
  grid: 1.3,
  converge: 1.2,
  density: 2,
};

/** Look per theme. Light theme draws ink on paper with normal blending, so it needs a little more alpha. */
const LOOK = {
  dark: { node: 0.9, edge: 0.17, pulse: 0.95, blending: THREE.AdditiveBlending },
  light: { node: 0.75, edge: 0.2, pulse: 0.8, blending: THREE.NormalBlending },
} as const;

interface NeuralLatticeProps {
  layout: LatticeLayout;
  nodeCount: number;
  pulseCount: number;
  /** Featured project accents (content), tinting the four clusters. */
  accents: readonly string[];
  palette: ScenePalette | null;
  isHome: boolean;
  /** 0..1 density cap from the performance monitor. */
  densityCap: number;
  /** Written by the scroll observer, read (and its velocity decayed) by the render loop. */
  scrollRef: RefObject<ScrollSignal>;
}

/**
 * The neural lattice: layered nodes, sparse edges, travelling signal pulses and a
 * converged "seed", all driven by shared uniforms. The only per-frame CPU work is
 * damping ~15 scalars and writing uniforms.
 */
export function NeuralLattice({
  layout,
  nodeCount,
  pulseCount,
  accents,
  palette,
  isHome,
  densityCap,
  scrollRef,
}: NeuralLatticeProps) {
  const accentKey = accents.join(",");
  const data = useMemo(() => generateLattice({ nodeCount, pulseCount, layout }), [nodeCount, pulseCount, layout]);
  const geometries = useMemo(
    () => buildLatticeGeometries(data, accentKey ? accentKey.split(",") : []),
    [data, accentKey],
  );
  const uniforms = useMemo(() => createLatticeUniforms(), []);
  const materials = useMemo(() => createLatticeMaterials(uniforms), [uniforms]);

  useEffect(() => () => disposeGeometries(geometries), [geometries]);
  useEffect(() => () => disposeMaterials(materials), [materials]);

  // GPU objects are created once (memo) for JSX, but mutated per frame only through
  // these scene-graph refs: render output stays pure.
  const groupRef = useRef<THREE.Group>(null);
  const nodesRef = useRef<THREE.Points>(null);
  const current = useRef<SceneState | null>(null);
  const scratch = useRef<SceneState>({ ...SCENE_STATES.hero });
  const flowTime = useRef(0);
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0, active: 0, targetActive: 0 });
  const theme = useRef<{ applied: ScenePalette | null; pending: ScenePalette | null; fade: number }>({
    applied: null,
    pending: null,
    fade: 0,
  });

  // Theme changes are applied inside the render loop with a brief dip to black,
  // so blending mode and colours swap invisibly.
  useEffect(() => {
    theme.current.pending = palette;
  }, [palette]);

  // Pointer: listened on window so the page stays fully interactive (the canvas has pointer-events: none).
  useEffect(() => {
    const p = pointer.current;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      p.tx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      p.ty = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
      p.targetActive = 1;
    };
    const onOut = (e: MouseEvent) => {
      if (!e.relatedTarget) p.targetActive = 0;
    };
    const onBlur = () => {
      p.targetActive = 0;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("mouseout", onOut);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseout", onOut);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  useFrame((state, rawDelta) => {
    const g = groupRef.current;
    const nodes = nodesRef.current;
    if (!g || !nodes) return;
    // Clamp delta so returning to a background tab never produces a jump.
    const dt = Math.min(rawDelta, 1 / 20);
    const damp = THREE.MathUtils.damp;
    // All four materials share one uniforms object, so writing through any of them updates every program.
    const u = (nodes.material as THREE.ShaderMaterial).uniforms as unknown as LatticeUniforms;
    const time = state.clock.elapsedTime;

    // 1 — Target state from the scroll position (or the ambient variant off the home page).
    const target = scratch.current;
    const signal = scrollRef.current;
    if (isHome) lerpState(SCENE_STATES[signal.from], SCENE_STATES[signal.to], signal.t, target);
    else Object.assign(target, SCENE_STATES.ambient);
    if (layout === "narrow") adaptForCompact(target, target);

    // 2 — Damp the live state toward it. The first frame starts a little dimmer and smaller than the
    // target (the DOM wrapper is crossfading from the static lattice at the same time), so the
    // entrance is quiet but never reads as empty.
    if (!current.current) {
      current.current = {
        ...target,
        intensity: target.intensity * 0.6,
        edges: target.edges * 0.6,
        pulses: 0,
        scale: target.scale * 0.96,
      };
    }
    const c = current.current;
    for (const key of SCENE_STATE_FIELDS) c[key] = damp(c[key], target[key], LAMBDA[key], dt);

    // 3 — Theme crossfade.
    const th = theme.current;
    const swap = th.pending !== null && th.pending !== th.applied;
    th.fade = damp(th.fade, swap ? 0 : 1, swap ? 12 : 3, dt);
    if (swap && th.pending && (th.applied === null || th.fade < 0.03)) {
      const p = th.pending;
      u.uNodeColor.value.set(p.node);
      u.uSignalA.value.set(p.signalA);
      u.uSignalB.value.set(p.signalB);
      u.uEdgeColor.value.set(p.node).lerp(u.uSignalB.value, 0.3);
      // Light theme draws ink on paper: additive light would vanish, so switch to normal blending.
      const blending = p.dark ? LOOK.dark.blending : LOOK.light.blending;
      for (const child of g.children) {
        const material = (child as THREE.Points | THREE.LineSegments).material;
        if (material && !Array.isArray(material)) material.blending = blending;
      }
      // The very first palette needs no dip: show it at full strength straight away.
      if (th.applied === null) th.fade = 1;
      th.applied = p;
    }
    const look = th.applied && !th.applied.dark ? LOOK.light : LOOK.dark;
    const fade = th.applied ? th.fade : 0;

    // 4 — Pointer easing.
    const pt = pointer.current;
    pt.x = damp(pt.x, pt.tx, 3.5, dt);
    pt.y = damp(pt.y, pt.ty, 3.5, dt);
    pt.active = damp(pt.active, pt.targetActive, 2.5, dt);

    // 5 — Placement. Sway is a slow oscillation (never an unbounded spin) so formations stay legible.
    const aspect = state.size.width / Math.max(1, state.size.height);
    const halfW = HALF_HEIGHT * aspect;
    const sway = Math.sin(time * 0.075) * c.sway;
    g.position.set(c.x * halfW, c.y * HALF_HEIGHT, c.z);
    g.rotation.set(c.tilt - pt.y * 0.05 * pt.active, c.yaw + sway + pt.x * 0.08 * pt.active, 0);
    g.scale.setScalar(c.scale * fitScale(layout, aspect));

    // 6 — Camera parallax, eased toward the pointer.
    const cam = state.camera;
    cam.position.x = damp(cam.position.x, pt.x * 0.45 * pt.active, 2, dt);
    cam.position.y = damp(cam.position.y, pt.y * 0.3 * pt.active, 2, dt);
    cam.lookAt(0, 0, 0);

    // 7 — Signal flow: scrolling literally pushes signal through the network.
    const speed = c.flow * (1 + Math.min(Math.abs(signal.velocity) * 0.6, 1.6));
    flowTime.current += dt * speed;
    signal.velocity = damp(signal.velocity, 0, 3, dt);

    // 8 — Uniforms.
    u.uTime.value = time;
    u.uFlowTime.value = flowTime.current;
    u.uMorphCluster.value = c.cluster;
    u.uMorphGrid.value = c.grid;
    u.uConverge.value = c.converge;
    u.uDensity.value = c.density * densityCap;
    u.uIntensity.value = c.intensity * look.node * fade;
    u.uEdgeOpacity.value = c.edges * Math.sqrt(Math.max(0, c.intensity)) * look.edge * fade;
    u.uPulseIntensity.value = c.pulses * look.pulse * fade;
    u.uSeed.value = c.converge * c.converge * Math.min(1, c.intensity) * fade;
    u.uFocusDist.value = cam.position.z - c.z;
    u.uAspect.value = aspect;
    u.uPixelRatio.value = state.viewport.dpr;
    u.uSize.value = layout === "wide" ? 9 : 7.5;
    u.uPointer.value.set(pt.x, pt.y);
    u.uPointerActive.value = pt.active;
  });

  return (
    <group ref={groupRef}>
      <lineSegments geometry={geometries.edges} material={materials.edges} frustumCulled={false} renderOrder={1} />
      <points ref={nodesRef} geometry={geometries.nodes} material={materials.nodes} frustumCulled={false} renderOrder={2} />
      <points geometry={geometries.pulses} material={materials.pulses} frustumCulled={false} renderOrder={3} />
      <points geometry={geometries.seed} material={materials.seed} frustumCulled={false} renderOrder={4} />
    </group>
  );
}
