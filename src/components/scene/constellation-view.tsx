"use client";

/**
 * The 3D skill constellation, drawn by the shared site canvas through a drei
 * <View>: the <View> element below is a DOM placeholder that drei tracks, and
 * its children render into <View.Port /> inside scene-canvas.tsx, scissored to
 * the placeholder's rectangle. Loaded lazily by skill-constellation.tsx only
 * once that canvas is live, so it adds no 3D code to the page's first load.
 */
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { PerspectiveCamera, View } from "@react-three/drei";
import * as THREE from "three";
import type { SkillCluster } from "@/content";
import { CONSTELLATION_RADIUS, buildConstellation, type ConstellationData } from "./constellation-geometry";
import {
  constellationLineFragment,
  constellationLineVertex,
  constellationPointFragment,
  constellationPointVertex,
} from "./shaders";
import { useScenePalette, type ScenePalette } from "./use-scene-palette";
import { VIEW_INDEX } from "./framing";

const FOV = 36;
const TAN_HALF = Math.tan(THREE.MathUtils.degToRad(FOV / 2));

export interface ConstellationViewProps {
  clusters: readonly SkillCluster[];
  /** Index of the selected cluster, or -1. */
  activeIndex: number;
  /** Index of the hovered cluster (written by the DOM pointer handler), or -1. */
  hoverRef: RefObject<number>;
  /** Written every frame: [ndcX, ndcY, inFront] per cluster core, for DOM-side picking. */
  projRef: RefObject<Float32Array>;
  className?: string;
}

/* ------------------------------------------------------------------------ */
/* Buffers                                                                   */
/* ------------------------------------------------------------------------ */

function buildGeometries(data: ConstellationData) {
  const { count, cores, satellites, orbits, links, dust } = data;
  const satTotal = satellites.reduce((s, list) => s + list.length, 0);
  const dustCount = dust.length / 4;

  // Points: cores, satellites, dust.
  const nPoints = count + satTotal + dustCount;
  const pos = new Float32Array(nPoints * 3);
  const off = new Float32Array(nPoints * 3);
  const orb = new Float32Array(nPoints * 4);
  const info = new Float32Array(nPoints * 4);
  let v = 0;
  const push = (
    p: ArrayLike<number>,
    pi: number,
    o: readonly number[],
    orbit: readonly number[],
    i: readonly [number, number, number, number],
  ) => {
    pos.set([p[pi], p[pi + 1], p[pi + 2]], v * 3);
    off.set(o, v * 3);
    orb.set(orbit, v * 4);
    info.set(i, v * 4);
    v++;
  };
  for (let c = 0; c < count; c++) {
    push(cores, c * 3, [0, 0, 0], orbits[c], [c, 0, 1, 0]);
    for (const s of satellites[c]) push(cores, c * 3, s.offset, orbits[c], [c, 1, s.level, s.phase]);
  }
  for (let d = 0; d < dustCount; d++) push(dust, d * 4, [0, 0, 0], [0, 1, 0, 0], [0, 2, dust[d * 4 + 3], d * 1.7]);

  const points = new THREE.BufferGeometry();
  points.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  points.setAttribute("aOffset", new THREE.BufferAttribute(off, 3));
  points.setAttribute("aOrbit", new THREE.BufferAttribute(orb, 4));
  points.setAttribute("aInfo", new THREE.BufferAttribute(info, 4));

  // Lines: core → each satellite (the satellite end orbits with its star), plus faint core ↔ core links.
  const nLines = (satTotal + links.length) * 2;
  const lPos = new Float32Array(nLines * 3);
  const lOff = new Float32Array(nLines * 3);
  const lOrb = new Float32Array(nLines * 4);
  const lInfo = new Float32Array(nLines * 4);
  let w = 0;
  const pushLine = (c: number, o: readonly number[], orbit: readonly number[], i: readonly number[]) => {
    lPos.set([cores[c * 3], cores[c * 3 + 1], cores[c * 3 + 2]], w * 3);
    lOff.set(o, w * 3);
    lOrb.set(orbit, w * 4);
    lInfo.set(i, w * 4);
    w++;
  };
  for (let c = 0; c < count; c++) {
    for (const s of satellites[c]) {
      pushLine(c, [0, 0, 0], orbits[c], [c, 1, 1, s.phase]);
      pushLine(c, s.offset, orbits[c], [c, 1, 1, s.phase]);
    }
  }
  for (const [a, b] of links) {
    pushLine(a, [0, 0, 0], [0, 1, 0, 0], [a, 0, 0.32, 0]);
    pushLine(b, [0, 0, 0], [0, 1, 0, 0], [b, 0, 0.32, 0]);
  }
  const lines = new THREE.BufferGeometry();
  lines.setAttribute("position", new THREE.BufferAttribute(lPos, 3));
  lines.setAttribute("aOffset", new THREE.BufferAttribute(lOff, 3));
  lines.setAttribute("aOrbit", new THREE.BufferAttribute(lOrb, 4));
  lines.setAttribute("aInfo", new THREE.BufferAttribute(lInfo, 4));

  return { points, lines };
}

function createUniforms(count: number) {
  return {
    uTime: { value: 0 },
    uGlow: { value: new Array<number>(Math.max(1, count)).fill(0) },
    uFocus: { value: 0 },
    uIntensity: { value: 0 },
    uPixelRatio: { value: 1 },
    uSize: { value: 9 },
    uLineOpacity: { value: 0.16 },
    uNodeColor: { value: new THREE.Color(1, 1, 1) },
    uSignalA: { value: new THREE.Color(1, 1, 1) },
    uSignalB: { value: new THREE.Color(1, 1, 1) },
    uLineColor: { value: new THREE.Color(1, 1, 1) },
  };
}
type ConstellationUniforms = ReturnType<typeof createUniforms>;

function createMaterials(count: number) {
  const uniforms = createUniforms(count);
  const common = { uniforms, transparent: true, depthWrite: false, depthTest: false, toneMapped: false };
  return {
    points: new THREE.ShaderMaterial({
      ...common,
      vertexShader: constellationPointVertex(count),
      fragmentShader: constellationPointFragment,
      blending: THREE.AdditiveBlending,
    }),
    lines: new THREE.ShaderMaterial({
      ...common,
      vertexShader: constellationLineVertex(count),
      fragmentShader: constellationLineFragment,
      blending: THREE.AdditiveBlending,
    }),
  };
}

/* ------------------------------------------------------------------------ */
/* Scene                                                                     */
/* ------------------------------------------------------------------------ */

function ConstellationScene({ clusters, activeIndex, hoverRef, projRef }: Omit<ConstellationViewProps, "className">) {
  const data = useMemo(() => buildConstellation(clusters), [clusters]);
  const geometries = useMemo(() => buildGeometries(data), [data]);
  const materials = useMemo(() => createMaterials(data.count), [data.count]);
  useEffect(
    () => () => {
      geometries.points.dispose();
      geometries.lines.dispose();
    },
    [geometries],
  );
  useEffect(
    () => () => {
      materials.points.dispose();
      materials.lines.dispose();
    },
    [materials],
  );

  const palette = useScenePalette();
  const appliedPalette = useRef<ScenePalette | null>(null);

  const groupRef = useRef<THREE.Group>(null);
  const pointsRef = useRef<THREE.Points>(null);
  const linesRef = useRef<THREE.LineSegments>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera>(null);
  const scratch = useRef({ v: new THREE.Vector3(), focus: new THREE.Vector3(), look: new THREE.Vector3() });

  useFrame((state, rawDelta) => {
    const g = groupRef.current;
    const pts = pointsRef.current;
    const lines = linesRef.current;
    const cam = cameraRef.current;
    if (!g || !pts || !lines || !cam) return;
    const dt = Math.min(rawDelta, 1 / 20);
    const damp = THREE.MathUtils.damp;
    const t = state.clock.elapsedTime;
    // Both materials share one uniforms object.
    const u = (pts.material as THREE.ShaderMaterial).uniforms as unknown as ConstellationUniforms;

    // Theme: token colours; ink-on-paper needs normal blending instead of additive light.
    if (palette && appliedPalette.current !== palette) {
      u.uNodeColor.value.set(palette.node);
      u.uSignalA.value.set(palette.signalA);
      u.uSignalB.value.set(palette.signalB);
      u.uLineColor.value.set(palette.node).lerp(u.uSignalB.value, 0.35);
      u.uLineOpacity.value = palette.dark ? 0.16 : 0.22;
      const blending = palette.dark ? THREE.AdditiveBlending : THREE.NormalBlending;
      (pts.material as THREE.ShaderMaterial).blending = blending;
      (lines.material as THREE.ShaderMaterial).blending = blending;
      appliedPalette.current = palette;
    }

    u.uTime.value = t;
    u.uPixelRatio.value = state.viewport.dpr;
    u.uIntensity.value = damp(u.uIntensity.value, palette ? 1 : 0, 1.4, dt);
    u.uFocus.value = damp(u.uFocus.value, activeIndex >= 0 ? 1 : 0, 3, dt);
    const hovered = hoverRef.current;
    const glow = u.uGlow.value;
    for (let i = 0; i < glow.length; i++) {
      const target = i === activeIndex ? 1 : i === hovered ? 0.5 : 0;
      glow[i] = damp(glow[i], target, 4, dt);
    }

    // The whole constellation turns very slowly; each system also orbits on its own (shader).
    g.rotation.set(0.2, t * 0.035, 0);
    g.updateMatrixWorld();

    // Camera: frame the constellation for this view's aspect, then lean toward the active system.
    const { v, focus, look } = scratch.current;
    const dist = CONSTELLATION_RADIUS / (TAN_HALF * Math.min(1, cam.aspect || 1));
    if (activeIndex >= 0 && activeIndex < data.count) {
      focus.fromArray(data.cores, activeIndex * 3).applyMatrix4(g.matrixWorld);
    } else {
      focus.set(0, 0, 0);
    }
    cam.position.x = damp(cam.position.x, focus.x * 0.24, 1.6, dt);
    cam.position.y = damp(cam.position.y, 0.15 + focus.y * 0.24, 1.6, dt);
    cam.position.z = damp(cam.position.z, dist - (activeIndex >= 0 ? 0.4 : 0) + focus.z * 0.2, 1.6, dt);
    look.x = damp(look.x, focus.x * 0.4, 1.8, dt);
    look.y = damp(look.y, focus.y * 0.4, 1.8, dt);
    look.z = damp(look.z, focus.z * 0.4, 1.8, dt);
    cam.lookAt(look);
    cam.updateMatrixWorld();

    // Screen positions of every core, for pointer picking in the DOM layer.
    const proj = projRef.current;
    if (proj.length >= data.count * 3) {
      for (let i = 0; i < data.count; i++) {
        v.fromArray(data.cores, i * 3).applyMatrix4(g.matrixWorld).project(cam);
        proj[i * 3] = v.x;
        proj[i * 3 + 1] = v.y;
        proj[i * 3 + 2] = v.z < 1 ? 1 : 0;
      }
    }
  });

  return (
    <>
      <PerspectiveCamera ref={cameraRef} makeDefault fov={FOV} position={[0, 0.15, 8]} near={0.1} far={60} />
      <group ref={groupRef}>
        <lineSegments ref={linesRef} geometry={geometries.lines} material={materials.lines} frustumCulled={false} />
        <points ref={pointsRef} geometry={geometries.points} material={materials.points} frustumCulled={false} />
      </group>
    </>
  );
}

export default function ConstellationView({ className, ...props }: ConstellationViewProps) {
  return (
    <View className={className} index={VIEW_INDEX}>
      <ConstellationScene {...props} />
    </View>
  );
}
