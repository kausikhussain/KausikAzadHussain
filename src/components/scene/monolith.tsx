"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { cameraPose, generateMonolith, type MonolithData, type MonolithLayout, type Vec3 } from "./monolith-geometry";
import {
  createFilamentMaterial,
  createGlassMaterial,
  createHaloMaterial,
  createParticleMaterial,
  createShaftMaterial,
} from "./monolith-shaders";
import { SCENE_STATES, SCENE_STATE_FIELDS, adaptForCompact, lerpState, type SceneState } from "./choreography";
import type { ScenePalette } from "./use-scene-palette";
import type { ScrollSignal } from "./use-scroll-choreography";

/** Shared, mutable runtime info read by the canvas (frame driver, post-processing). Never React state. */
export interface SceneRuntime {
  /** The live (damped) scene state. */
  state: SceneState;
  /** Scene is behind content and has settled: the driver may render at a lower rate. */
  settled: boolean;
}

/** Damping speeds per field (higher = snappier). The camera travels a little slower than the light changes. */
const LAMBDA: Record<keyof SceneState, number> = {
  frameX: 1.6,
  frameY: 1.6,
  dist: 1.4,
  orbit: 1.2,
  elev: 1.4,
  sway: 1,
  exposure: 2,
  filaments: 2,
  flow: 1.5,
  particles: 2,
  shafts: 2,
  fog: 1.6,
  warm: 1.8,
  violet: 1.8,
  accent: 1.8,
  lamp: 1.8,
  grid: 1.1,
  converge: 1,
  bloom: 2,
};

const UP = new THREE.Vector3(0, 1, 0);
const DOWN = new THREE.Vector3(0, -1, 0);

/* ------------------------------------------------------------------------------------------------
 * Geometry builders
 * ----------------------------------------------------------------------------------------------*/

interface StrutBase {
  mid: THREE.Vector3;
  quat: THREE.Quaternion;
  length: number;
  thickness: number;
}

function strutBases(data: MonolithData): StrutBase[] {
  return data.struts.map(({ a, b, thickness }) => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va);
    const length = dir.length();
    return {
      mid: va.add(vb).multiplyScalar(0.5),
      quat: new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()),
      length,
      thickness,
    };
  });
}

/** All filaments as one tube geometry with `aT` (0 → 1 along the fibre) and `aSeed`. */
function buildFilaments(filaments: Vec3[][], layout: MonolithLayout): THREE.BufferGeometry {
  const positions: number[] = [];
  const ts: number[] = [];
  const seeds: number[] = [];
  const indices: number[] = [];
  let offset = 0;
  filaments.forEach((ctrl, f) => {
    const curve = new THREE.CatmullRomCurve3(ctrl.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.5);
    const outward = ctrl[ctrl.length - 1][0] < -6;
    const radius = outward ? 0.018 : 0.012 + (f % 3) * 0.003;
    const tube = new THREE.TubeGeometry(curve, ctrl.length * (layout === "wide" ? 14 : 9), radius, layout === "wide" ? 5 : 4, false);
    const pos = tube.getAttribute("position");
    const uv = tube.getAttribute("uv");
    const seed = ((f * 0.618034) % 1 + 1) % 1;
    for (let v = 0; v < pos.count; v++) {
      positions.push(pos.getX(v), pos.getY(v), pos.getZ(v));
      ts.push(uv.getX(v));
      seeds.push(seed);
    }
    const index = tube.getIndex();
    if (index) for (let n = 0; n < index.count; n++) indices.push(index.getX(n) + offset);
    offset += pos.count;
    tube.dispose();
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("aT", new THREE.Float32BufferAttribute(ts, 1));
  geometry.setAttribute("aSeed", new THREE.Float32BufferAttribute(seeds, 1));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

function buildParticles(data: MonolithData): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(data.particles, 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(data.particleSeeds, 1));
  return geometry;
}

function buildCellGeometry(data: MonolithData): THREE.BoxGeometry {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const seeds = new Float32Array(data.cells.length);
  const lit = new Float32Array(data.cells.length);
  data.cells.forEach((c, i) => {
    seeds[i] = c.seed;
    lit[i] = c.lit ? 1 : 0;
  });
  geometry.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 1));
  geometry.setAttribute("aLit", new THREE.InstancedBufferAttribute(lit, 1));
  return geometry;
}

/* ------------------------------------------------------------------------------------------------
 * The Monolith
 * ----------------------------------------------------------------------------------------------*/

interface MonolithProps {
  layout: MonolithLayout;
  palette: ScenePalette | null;
  isHome: boolean;
  /** 0..1 share of the particle field drawn (performance tiers). */
  particleFraction: number;
  /** Featured project accents (content) used to light the projects chamber. */
  accents: readonly string[];
  scrollRef: RefObject<ScrollSignal>;
  onRuntime: (state: SceneState, settled: boolean) => void;
}

export function Monolith({ layout, palette, isHome, particleFraction, accents, scrollRef, onRuntime }: MonolithProps) {
  const wide = layout === "wide";
  const data = useMemo(() => generateMonolith(layout), [layout]);
  const struts = useMemo(() => strutBases(data), [data]);

  // Research plate faces the camera at the research orbit.
  const gridTargets = useMemo(() => {
    const yaw = SCENE_STATES.research.orbit;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    return data.cells.map(({ gridPosition: [x, y, z] }) => new THREE.Vector3(x * c + z * s, y, -x * s + z * c));
  }, [data]);
  const gridQuat = useMemo(() => new THREE.Quaternion().setFromAxisAngle(UP, SCENE_STATES.research.orbit), []);

  const geo = useMemo(
    () => ({
      strut: new THREE.BoxGeometry(1, 1, 1),
      cell: buildCellGeometry(data),
      filaments: buildFilaments(data.filaments, layout),
      particles: buildParticles(data),
      core: new THREE.IcosahedronGeometry(1, 2),
      halo: new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0], 3)),
      shafts: data.shafts.map(({ radius, length }) => new THREE.ConeGeometry(radius, length, 28, 1, true).translate(0, -length / 2, 0)),
    }),
    [data, layout],
  );

  const mat = useMemo(() => {
    // Brushed metal: anisotropic highlights on the physical material where affordable.
    const metal = wide
      ? new THREE.MeshPhysicalMaterial({ color: "#9aa3b5", metalness: 0.92, roughness: 0.3, anisotropy: 0.75, clearcoat: 0.25, clearcoatRoughness: 0.4 })
      : new THREE.MeshStandardMaterial({ color: "#9aa3b5", metalness: 0.9, roughness: 0.34 });
    return {
      metal,
      glass: createGlassMaterial(),
      filament: createFilamentMaterial(),
      particle: createParticleMaterial(),
      shafts: data.shafts.map(() => createShaftMaterial()),
      halo: createHaloMaterial(),
      core: new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }),
    };
  }, [data, wide]);

  useEffect(
    () => () => {
      geo.strut.dispose();
      geo.cell.dispose();
      geo.filaments.dispose();
      geo.particles.dispose();
      geo.core.dispose();
      geo.halo.dispose();
      geo.shafts.forEach((g) => g.dispose());
    },
    [geo],
  );
  useEffect(
    () => () => {
      mat.metal.dispose();
      mat.glass.dispose();
      mat.filament.dispose();
      mat.particle.dispose();
      mat.shafts.forEach((m) => m.dispose());
      mat.halo.dispose();
      mat.core.dispose();
    },
    [mat],
  );

  // Shaft placement (world space, outside the sculpture so they never tilt with it).
  const shaftPoses = useMemo(
    () =>
      data.shafts.map(({ origin, direction }) => ({
        position: new THREE.Vector3(...origin),
        quaternion: new THREE.Quaternion().setFromUnitVectors(DOWN, new THREE.Vector3(...direction)),
      })),
    [data],
  );

  const bgRef = useRef<THREE.Color>(null);
  const fogRef = useRef<THREE.FogExp2>(null);

  const accentColors = useMemo(() => accents.map((a) => new THREE.Color(a)), [accents]);

  const sculptureRef = useRef<THREE.Group>(null);
  const strutsRef = useRef<THREE.InstancedMesh>(null);
  const cellsRef = useRef<THREE.InstancedMesh>(null);
  const filamentsRef = useRef<THREE.Mesh>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const haloRef = useRef<THREE.Points>(null);
  const shaftsRef = useRef<(THREE.Mesh | null)[]>([]);
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const rimRef = useRef<THREE.DirectionalLight>(null);
  const lampRef = useRef<THREE.SpotLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const coreRef = useRef<THREE.Mesh>(null);

  const current = useRef<SceneState | null>(null);
  const target = useRef<SceneState>({ ...SCENE_STATES.hero });
  const flowTime = useRef(0);
  const morph = useRef({ grid: -1, converge: -1 });
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0, active: 0, targetActive: 0 });
  const applied = useRef<ScenePalette | null>(null);
  // New meshes / materials (layout change) need matrices and palette written on the next frame.
  useEffect(() => {
    morph.current.grid = -1;
    applied.current = null;
  }, [geo, mat]);
  const paletteRef = useRef(palette);
  useEffect(() => {
    paletteRef.current = palette;
  }, [palette]);

  // Scratch objects (no allocation in the frame loop).
  const tmp = useMemo(
    () => ({
      m: new THREE.Matrix4(),
      p: new THREE.Vector3(),
      s: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      key: new THREE.Color(),
      ivory: new THREE.Color(),
      warm: new THREE.Color(),
      violet: new THREE.Color(),
      cool: new THREE.Color(),
      accent: new THREE.Color(),
      lookAt: new THREE.Vector3(),
    }),
    [],
  );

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

  /** Writes instance matrices for the current grid / converge morph (only when they change). */
  const writeInstances = (grid: number) => {
    const sm = strutsRef.current;
    const cm = cellsRef.current;
    if (!sm || !cm) return;
    const { m, p, s, q } = tmp;
    // Struts contract to short ticks while the cells reorganise.
    const shrink = 1 - 0.82 * grid;
    for (let i = 0; i < struts.length; i++) {
      const st = struts[i];
      s.set(st.thickness, st.length * shrink, st.thickness);
      m.compose(st.mid, st.quat, s);
      sm.setMatrixAt(i, m);
    }
    sm.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < data.cells.length; i++) {
      const c = data.cells[i];
      // Staggered by seed so the reorganisation reads as a sweep, not a jump.
      const g = THREE.MathUtils.smoothstep(grid, c.seed * 0.45, c.seed * 0.45 + 0.55);
      p.set(...c.position).lerp(gridTargets[i], g);
      s.set(c.scale[0] + (0.52 - c.scale[0]) * g, c.scale[1] + (0.52 - c.scale[1]) * g, c.scale[2] + (0.05 - c.scale[2]) * g);
      q.identity().slerp(gridQuat, g);
      m.compose(p, q, s);
      cm.setMatrixAt(i, m);
    }
    cm.instanceMatrix.needsUpdate = true;
  };

  /** Mounted Three.js materials read through mesh refs so `useMemo` materials stay immutable to React Compiler. */
  const getMaterials = () => {
    const metal = strutsRef.current?.material as THREE.MeshStandardMaterial | undefined;
    const glass = cellsRef.current?.material as THREE.ShaderMaterial | undefined;
    const filament = filamentsRef.current?.material as THREE.ShaderMaterial | undefined;
    const particle = particlesRef.current?.material as THREE.ShaderMaterial | undefined;
    const halo = haloRef.current?.material as THREE.ShaderMaterial | undefined;
    const core = coreRef.current?.material as THREE.MeshBasicMaterial | undefined;
    if (!metal || !glass || !filament || !particle || !halo || !core) return null;
    const shafts = data.shafts
      .map((_, i) => shaftsRef.current[i]?.material as THREE.ShaderMaterial | undefined)
      .filter((m): m is THREE.ShaderMaterial => Boolean(m));
    return { metal, glass, filament, particle, halo, core, shafts };
  };

  const applyPalette = (p: ScenePalette) => {
    const mSet = getMaterials();
    if (!mSet) return false;
    fogRef.current?.color.set(p.background);
    bgRef.current?.set(p.background);
    const additive = p.dark ? 1 : 0;
    const blending = p.dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    const all = [mSet.glass, mSet.filament, mSet.particle, ...mSet.shafts];
    for (const m of all) {
      m.uniforms.uFogColor.value.set(p.background);
      if ("uAdditive" in m.uniforms) m.uniforms.uAdditive.value = additive;
      m.blending = blending;
      m.needsUpdate = true;
    }
    mSet.glass.uniforms.uSignal.value.set(p.signalA);
    mSet.glass.uniforms.uTint.value.set(p.dark ? p.silver : p.node);
    mSet.glass.uniforms.uEdge.value.set(p.dark ? p.node : p.node);
    mSet.filament.uniforms.uColorA.value.set(p.signalA);
    mSet.filament.uniforms.uColorB.value.set(p.signalB);
    mSet.particle.uniforms.uColor.value.set(p.dark ? p.node : p.silver);
    mSet.particle.uniforms.uSignal.value.set(p.signalA);
    mSet.halo.uniforms.uColor.value.set(p.signalA);
    mSet.core.color.set(p.signalA).multiplyScalar(p.dark ? 3 : 1);
    mSet.metal.color.set(p.dark ? "#9aa3b5" : "#5d6472");
    tmp.ivory.set(p.node);
    tmp.warm.set(p.warm);
    tmp.violet.set(p.violet);
    tmp.cool.set(p.signalA);
    rimRef.current?.color.set(p.cobalt);
    return true;
  };

  useFrame((state, rawDelta) => {
    const sculpture = sculptureRef.current;
    const mSet = getMaterials();
    if (!sculpture || !mSet) return;
    // Clamp delta so a long pause never produces a jump.
    const dt = Math.min(rawDelta, 1 / 20);
    const damp = THREE.MathUtils.damp;
    const time = state.clock.elapsedTime;

    // 1 — Palette.
    const pal = paletteRef.current;
    if (pal && pal !== applied.current && applyPalette(pal)) {
      applied.current = pal;
    }
    const dark = applied.current?.dark ?? true;

    // 2 — Target state from the scroll position (or the ambient variant off the home page).
    const signal = scrollRef.current;
    const tgt = target.current;
    if (isHome) lerpState(SCENE_STATES[signal.from], SCENE_STATES[signal.to], signal.t, tgt);
    else Object.assign(tgt, SCENE_STATES.ambient);
    if (!wide) adaptForCompact(tgt, tgt);

    // 3 — Damp the live state toward it. The first frame starts slightly further away and dimmer,
    // so the crossfade from the static poster reads as a slow push-in.
    if (!current.current) current.current = { ...tgt, dist: tgt.dist * 1.12, exposure: tgt.exposure * 0.5, filaments: 0 };
    const c = current.current;
    let travel = 0;
    for (const key of SCENE_STATE_FIELDS) {
      c[key] = damp(c[key], tgt[key], LAMBDA[key], dt);
      travel += Math.abs(tgt[key] - c[key]);
    }

    // 4 — Pointer easing.
    const pt = pointer.current;
    pt.x = damp(pt.x, pt.tx, 3, dt);
    pt.y = damp(pt.y, pt.ty, 3, dt);
    pt.active = damp(pt.active, pt.targetActive, 2.5, dt);

    // 5 — Camera: orbit + dolly, with a film offset for composition (keeps perspective honest).
    const cam = state.camera as THREE.PerspectiveCamera;
    const idle = Math.sin(time * 0.06) * c.sway;
    const { eye, target: look } = cameraPose(c.orbit + idle + pt.x * 0.05 * pt.active, c.elev + pt.y * 0.03 * pt.active, c.dist, c.frameY);
    cam.position.set(...eye);
    tmp.lookAt.set(...look);
    cam.lookAt(tmp.lookAt);
    const filmWidth = cam.filmGauge * Math.min(cam.aspect, 1);
    const film = -c.frameX * (filmWidth / 2);
    if (Math.abs(cam.filmOffset - film) > 1e-4) {
      cam.filmOffset = film;
      cam.updateProjectionMatrix();
    }

    // 6 — Sculpture: a subtle tilt toward the pointer; converge collapses it into the core.
    const conv = c.converge;
    sculpture.rotation.set(pt.y * 0.05 * pt.active, pt.x * 0.08 * pt.active + conv * 1.2, 0);
    sculpture.scale.setScalar(Math.max(0.001, 1 - 0.97 * THREE.MathUtils.smootherstep(conv, 0, 1)));

    const gridChanged = Math.abs(morph.current.grid - c.grid) > 5e-4;
    if (gridChanged) {
      writeInstances(c.grid);
      morph.current.grid = c.grid;
    }

    // 7 — Lights. The key follows the pointer and takes the chamber's tint.
    const key = keyRef.current;
    const rim = rimRef.current;
    const lamp = lampRef.current;
    const hemi = hemiRef.current;
    const k = tmp.key.copy(tmp.ivory);
    if (c.accent > 0.001 && accentColors.length) {
      const phase = (time * 0.08) % accentColors.length;
      const i = Math.floor(phase);
      tmp.accent.copy(accentColors[i]).lerp(accentColors[(i + 1) % accentColors.length], THREE.MathUtils.smoothstep(phase - i, 0.6, 1));
      k.lerp(tmp.accent, c.accent * 0.85);
    }
    k.lerp(tmp.violet, c.violet * 0.8).lerp(tmp.warm, c.warm * 0.85);
    const lampDim = 1 - c.lamp * 0.75;
    if (key) {
      key.color.copy(k);
      key.intensity = 3.2 * c.exposure * lampDim;
      key.position.set(-6 + pt.x * 7 * pt.active, 8 + pt.y * 5 * pt.active, 7);
    }
    if (rim) rim.intensity = 4.5 * c.exposure * lampDim;
    if (lamp) {
      lamp.intensity = 260 * c.lamp;
      lamp.color.copy(tmp.warm).lerp(tmp.ivory, 0.55);
    }
    if (hemi) hemi.intensity = 0.25 * c.exposure;

    const envI = (0.18 + 1.05 * c.exposure) * lampDim;
    if (mSet.metal.envMapIntensity !== envI) mSet.metal.envMapIntensity = envI;

    // 8 — Atmosphere.
    if (fogRef.current) fogRef.current.density = c.fog;
    for (const m of [mSet.glass, mSet.filament, mSet.particle, ...mSet.shafts]) m.uniforms.uFogDensity.value = c.fog;

    // 9 — Signal flow: scrolling pushes signal through the filaments.
    const speed = c.flow * (1 + Math.min(Math.abs(signal.velocity) * 0.8, 2));
    flowTime.current += dt * speed;
    signal.velocity = damp(signal.velocity, 0, 3, dt);

    // 10 — Uniforms.
    const aspect = state.size.width / Math.max(1, state.size.height);
    const g = mSet.glass.uniforms;
    g.uTime.value = time;
    g.uExposure.value = c.exposure * lampDim + c.lamp * 0.25;
    g.uKeyColor.value.copy(k);
    if (key) g.uKeyDir.value.copy(key.position).normalize();
    g.uLit.value = 0.4 + 0.6 * c.filaments;
    const f = mSet.filament.uniforms;
    f.uFlowTime.value = flowTime.current;
    f.uIntensity.value = c.filaments * (dark ? 1 : 0.8);
    f.uPointer.value.set(pt.x, pt.y);
    f.uPointerActive.value = pt.active;
    f.uAspect.value = aspect;
    const pu = mSet.particle.uniforms;
    pu.uTime.value = time;
    pu.uIntensity.value = c.particles * (0.6 + 0.4 * c.exposure);
    pu.uPixelRatio.value = state.viewport.dpr;
    pu.uSize.value = wide ? 30 : 24;
    mSet.shafts.forEach((m, i) => {
      m.uniforms.uTime.value = time;
      m.uniforms.uStrength.value = dark ? c.shafts * data.shafts[i].strength * (0.5 + 0.5 * c.exposure) * lampDim : 0;
      m.uniforms.uColor.value.copy(k).lerp(tmp.cool, 0.25);
      m.uniforms.uLength.value = data.shafts[i].length;
    });
    const h = mSet.halo.uniforms;
    h.uIntensity.value = (dark ? 1 : 0.4) * (0.22 + 0.25 * c.filaments * c.exposure + conv * 1.6);
    h.uPixelRatio.value = state.viewport.dpr;
    h.uSize.value = (wide ? 220 : 160) * (1 + conv * 1.6);
    if (coreRef.current) coreRef.current.scale.setScalar(0.12 + conv * 0.16 + Math.sin(time * 2) * 0.006);

    const points = particlesRef.current;
    if (points) points.geometry.setDrawRange(0, Math.floor((data.particles.length / 3) * particleFraction));

    // 11 — Runtime info for the canvas.
    const behind = !isHome || signal.from !== "hero" || signal.t > 0.6;
    onRuntime(c, behind && travel < 0.02 && Math.abs(signal.velocity) < 0.02 && pt.active < 0.05);
  });

  return (
    <>
      <color ref={bgRef} attach="background" args={["#05070d"]} />
      <fogExp2 ref={fogRef} attach="fog" args={["#05070d", 0.035]} />
      <Environment frames={1} resolution={wide ? 256 : 128}>
        {/* A studio of light-formers (no HDR download): a softbox overhead, two long strip lights and a cool ring. */}
        <Lightformer form="rect" intensity={3} color="#e9eefc" scale={[12, 6, 1]} position={[0, 9, 2]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={4} color="#bfe9ff" scale={[1.2, 16, 1]} position={[-8, 1, 3]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2.5} color="#9fb2ff" scale={[1, 14, 1]} position={[8, 0, -4]} target={[0, 0, 0]} />
        <Lightformer form="ring" intensity={2} color="#4cc9ff" scale={6} position={[0, -2, -9]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.8} color="#ffffff" scale={[20, 2, 1]} position={[0, -6, 6]} target={[0, 0, 0]} />
      </Environment>

      <hemisphereLight ref={hemiRef} args={["#9fb4d8", "#05070d", 0.25]} />
      <directionalLight ref={keyRef} position={[-6, 8, 7]} intensity={3} />
      <directionalLight ref={rimRef} position={[7, 3, -8]} intensity={4} color="#2f56ff" />
      <spotLight ref={lampRef} position={[0, 12, 2]} angle={0.32} penumbra={0.9} decay={2} distance={30} intensity={0} />

      <group ref={sculptureRef}>
        <instancedMesh ref={strutsRef} args={[geo.strut, mat.metal, struts.length]} frustumCulled={false} />
        <mesh ref={filamentsRef} geometry={geo.filaments} material={mat.filament} frustumCulled={false} renderOrder={3} />
        <instancedMesh ref={cellsRef} args={[geo.cell, mat.glass, data.cells.length]} frustumCulled={false} renderOrder={2} />
      </group>

      {/* The luminous core (and the contact finale's single node). */}
      <mesh ref={coreRef} geometry={geo.core} material={mat.core} renderOrder={4} />
      <points ref={haloRef} geometry={geo.halo} material={mat.halo} frustumCulled={false} renderOrder={6} />

      <points ref={particlesRef} geometry={geo.particles} material={mat.particle} frustumCulled={false} renderOrder={5} />
      {geo.shafts.map((g, i) => (
        <mesh
          key={i}
          ref={(el) => {
            shaftsRef.current[i] = el;
          }}
          geometry={g}
          material={mat.shafts[i]}
          position={shaftPoses[i].position}
          quaternion={shaftPoses[i].quaternion}
          frustumCulled={false}
          renderOrder={1}
        />
      ))}
    </>
  );
}
