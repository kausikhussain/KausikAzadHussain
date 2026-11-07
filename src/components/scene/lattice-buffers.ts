import * as THREE from "three";
import type { LatticeData } from "./lattice-geometry";
import {
  edgeFragment,
  edgeVertex,
  nodeFragment,
  nodeVertex,
  pulseFragment,
  pulseVertex,
  seedFragment,
  seedVertex,
} from "./shaders";

/** Comet tail length of each pulse (head + trailing points). */
export const PULSE_TAIL = 3;

export interface LatticeGeometries {
  nodes: THREE.BufferGeometry;
  edges: THREE.BufferGeometry;
  pulses: THREE.BufferGeometry;
  seed: THREE.BufferGeometry;
}

const attr = (array: Float32Array, size: number) => new THREE.BufferAttribute(array, size);

/**
 * Turns lattice data into static GPU buffers. Built once per (count, layout);
 * nothing in here is touched per frame.
 * `accents` tint the four project clusters (from `project.accent` in content).
 */
export function buildLatticeGeometries(data: LatticeData, accents: readonly string[]): LatticeGeometries {
  const n = data.nodeCount;

  // ---- Nodes ----
  const meta = new Float32Array(n * 4);
  const tint = new Float32Array(n * 3);
  const accentColors = accents.length > 0 ? accents.map((hex) => new THREE.Color(hex)) : [];
  for (let i = 0; i < n; i++) {
    meta[i * 4] = data.rand[i];
    meta[i * 4 + 1] = data.size[i];
    meta[i * 4 + 2] = data.layer[i];
    meta[i * 4 + 3] = data.hub[i];
    const c = accentColors.length > 0 ? accentColors[data.clusterId[i] % accentColors.length] : null;
    tint[i * 3] = c ? c.r : 1;
    tint[i * 3 + 1] = c ? c.g : 1;
    tint[i * 3 + 2] = c ? c.b : 1;
  }
  const nodes = new THREE.BufferGeometry();
  nodes.setAttribute("position", attr(data.base, 3));
  nodes.setAttribute("aCluster", attr(data.cluster, 3));
  nodes.setAttribute("aGrid", attr(data.grid, 3));
  nodes.setAttribute("aMeta", attr(meta, 4));
  nodes.setAttribute("aTint", attr(tint, 3));

  // ---- Edges (two vertices per edge, each carrying its node's three positions) ----
  const edgeCount = data.edges.length / 2;
  const ePos = new Float32Array(edgeCount * 6);
  const eCluster = new Float32Array(edgeCount * 6);
  const eGrid = new Float32Array(edgeCount * 6);
  const eRand = new Float32Array(edgeCount * 2);
  const eInfo = new Float32Array(edgeCount * 8);
  for (let e = 0; e < edgeCount; e++) {
    const a = data.edges[e * 2];
    const b = data.edges[e * 2 + 1];
    const maxRand = Math.max(data.rand[a], data.rand[b]);
    const sameCluster = data.clusterId[a] === data.clusterId[b] ? 1 : 0;
    const sameTwin = data.twin[a] === data.twin[b] ? 1 : 0;
    [a, b].forEach((node, k) => {
      const v = e * 2 + k;
      for (let j = 0; j < 3; j++) {
        ePos[v * 3 + j] = data.base[node * 3 + j];
        eCluster[v * 3 + j] = data.cluster[node * 3 + j];
        eGrid[v * 3 + j] = data.grid[node * 3 + j];
      }
      eRand[v] = data.rand[node];
      eInfo[v * 4] = maxRand;
      eInfo[v * 4 + 1] = sameCluster;
      eInfo[v * 4 + 2] = sameTwin;
      eInfo[v * 4 + 3] = data.layer[node];
    });
  }
  const edges = new THREE.BufferGeometry();
  edges.setAttribute("position", attr(ePos, 3));
  edges.setAttribute("aCluster", attr(eCluster, 3));
  edges.setAttribute("aGrid", attr(eGrid, 3));
  edges.setAttribute("aRand", attr(eRand, 1));
  edges.setAttribute("aEdge", attr(eInfo, 4));

  // ---- Pulses (PULSE_TAIL points per pulse; motion lives in the vertex shader) ----
  const pCount = data.pulseEdges.length;
  const vCount = pCount * PULSE_TAIL;
  const pStart = new Float32Array(vCount * 3);
  const pEnd = new Float32Array(vCount * 3);
  const pClusterA = new Float32Array(vCount * 3);
  const pClusterB = new Float32Array(vCount * 3);
  const pGridA = new Float32Array(vCount * 3);
  const pGridB = new Float32Array(vCount * 3);
  const pParams = new Float32Array(vCount * 4);
  const pExtra = new Float32Array(vCount * 4);
  for (let p = 0; p < pCount; p++) {
    const e = data.pulseEdges[p];
    const a = data.edges[e * 2];
    const b = data.edges[e * 2 + 1];
    for (let tail = 0; tail < PULSE_TAIL; tail++) {
      const v = p * PULSE_TAIL + tail;
      for (let j = 0; j < 3; j++) {
        pStart[v * 3 + j] = data.base[a * 3 + j];
        pEnd[v * 3 + j] = data.base[b * 3 + j];
        pClusterA[v * 3 + j] = data.cluster[a * 3 + j];
        pClusterB[v * 3 + j] = data.cluster[b * 3 + j];
        pGridA[v * 3 + j] = data.grid[a * 3 + j];
        pGridB[v * 3 + j] = data.grid[b * 3 + j];
      }
      pParams[v * 4] = data.pulseSpeed[p];
      pParams[v * 4 + 1] = data.pulsePhase[p];
      pParams[v * 4 + 2] = data.rand[a];
      pParams[v * 4 + 3] = data.rand[b];
      pExtra[v * 4] = tail;
      pExtra[v * 4 + 1] = data.clusterId[a] === data.clusterId[b] ? 1 : 0;
      pExtra[v * 4 + 2] = data.twin[a] === data.twin[b] ? 1 : 0;
      pExtra[v * 4 + 3] = Math.max(data.rand[a], data.rand[b]);
    }
  }
  const pulses = new THREE.BufferGeometry();
  pulses.setAttribute("position", attr(pStart, 3));
  pulses.setAttribute("aEnd", attr(pEnd, 3));
  pulses.setAttribute("aClusterA", attr(pClusterA, 3));
  pulses.setAttribute("aClusterB", attr(pClusterB, 3));
  pulses.setAttribute("aGridA", attr(pGridA, 3));
  pulses.setAttribute("aGridB", attr(pGridB, 3));
  pulses.setAttribute("aParams", attr(pParams, 4));
  pulses.setAttribute("aExtra", attr(pExtra, 4));

  // ---- Seed: the single bright node the lattice converges into ----
  const seed = new THREE.BufferGeometry();
  seed.setAttribute("position", attr(new Float32Array([0, 0, 0]), 3));

  return { nodes, edges, pulses, seed };
}

export function disposeGeometries(g: LatticeGeometries) {
  g.nodes.dispose();
  g.edges.dispose();
  g.pulses.dispose();
  g.seed.dispose();
}

/** One uniform object shared by all lattice materials: a single write updates every program. */
export function createLatticeUniforms() {
  return {
    uTime: { value: 0 },
    uFlowTime: { value: 0 },
    uMorphCluster: { value: 0 },
    uMorphGrid: { value: 0 },
    uConverge: { value: 0 },
    uDensity: { value: 1 },
    uPointer: { value: new THREE.Vector2(9, 9) },
    uPointerActive: { value: 0 },
    uAspect: { value: 1 },
    uFocusDist: { value: 16 },
    uPixelRatio: { value: 1 },
    uNodeColor: { value: new THREE.Color(1, 1, 1) },
    uSignalA: { value: new THREE.Color(1, 1, 1) },
    uSignalB: { value: new THREE.Color(1, 1, 1) },
    uEdgeColor: { value: new THREE.Color(1, 1, 1) },
    uSize: { value: 8 },
    uIntensity: { value: 0 },
    uDof: { value: 0.14 },
    uTintAmount: { value: 0.55 },
    uEdgeOpacity: { value: 0 },
    uPulseSize: { value: 13 },
    uPulseIntensity: { value: 0 },
    uSeedSize: { value: 70 },
    uSeed: { value: 0 },
  };
}

export type LatticeUniforms = ReturnType<typeof createLatticeUniforms>;

export interface LatticeMaterials {
  nodes: THREE.ShaderMaterial;
  edges: THREE.ShaderMaterial;
  pulses: THREE.ShaderMaterial;
  seed: THREE.ShaderMaterial;
}

export function createLatticeMaterials(uniforms: LatticeUniforms): LatticeMaterials {
  const make = (vertexShader: string, fragmentShader: string) =>
    new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
  return {
    nodes: make(nodeVertex, nodeFragment),
    edges: make(edgeVertex, edgeFragment),
    pulses: make(pulseVertex, pulseFragment),
    seed: make(seedVertex, seedFragment),
  };
}

export function disposeMaterials(m: LatticeMaterials) {
  m.nodes.dispose();
  m.edges.dispose();
  m.pulses.dispose();
  m.seed.dispose();
}
