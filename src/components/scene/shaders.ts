/**
 * GLSL for the neural lattice and the skill constellation.
 *
 * Every animated quantity is computed on the GPU from a handful of uniforms
 * (time, morph weights, pointer). The CPU never loops over vertex arrays per frame.
 * Fragment shaders end with <colorspace_fragment> so token colours (sRGB hex)
 * render exactly as designed under three's colour management.
 */

/** Shared uniforms + helpers: morphing between formations and pointer proximity. */
const LATTICE_COMMON = /* glsl */ `
uniform float uTime;
uniform float uFlowTime;
uniform float uMorphCluster;
uniform float uMorphGrid;
uniform float uConverge;
uniform float uDensity;
uniform vec2 uPointer;
uniform float uPointerActive;
uniform float uAspect;
uniform float uFocusDist;
uniform float uPixelRatio;

// Per-node stagger so formations assemble like a flock, not a tween.
float stagger(float m, float r) {
  float s = r * 0.4;
  return smoothstep(s, s + 0.6, m);
}

vec3 morphPosition(vec3 base, vec3 cluster, vec3 grid, float r) {
  vec3 p = mix(base, cluster, stagger(uMorphCluster, r));
  float g = stagger(uMorphGrid, r);
  p = mix(p, grid, g);

  // Slow organic breathing; nearly still once ordered into the grid.
  float t = uTime * 0.22 + r * 6.2831;
  vec3 drift = vec3(
    sin(t + p.y * 0.8),
    sin(t * 0.83 + p.z * 0.7 + 1.7),
    sin(t * 1.13 + p.x * 0.6 + 3.1)
  );
  p += drift * 0.045 * (1.0 - 0.75 * g);

  // Converge into one luminous seed: most nodes tight, a few outliers as a halo.
  float c = smoothstep(r * 0.3, r * 0.3 + 0.7, uConverge);
  float len = length(p);
  vec3 dir = len > 0.0001 ? p / len : vec3(0.0);
  vec3 seed = dir * (0.1 + 0.62 * r * r * r);
  return mix(p, seed, c);
}

// Screen-space proximity to the pointer (aspect-corrected), 0..1.
float pointerGlow(vec4 clip) {
  vec2 ndc = clip.xy / max(clip.w, 0.0001);
  vec2 d = (ndc - uPointer) * vec2(uAspect, 1.0);
  return exp(-dot(d, d) * 9.0) * uPointerActive;
}

// Distance fog relative to the focal plane: far nodes recede into the dark.
float depthFog(float depth) {
  return 1.0 - 0.82 * smoothstep(uFocusDist + 1.0, uFocusDist + 8.0, depth);
}
`;

/* ------------------------------------------------------------------------ */
/* Nodes                                                                     */
/* ------------------------------------------------------------------------ */

export const nodeVertex = /* glsl */ `
${LATTICE_COMMON}
attribute vec3 aCluster;
attribute vec3 aGrid;
attribute vec4 aMeta;   // rand, size, layer (0..1), hub
attribute vec3 aTint;   // project accent of the node's cluster

uniform float uSize;
uniform float uIntensity;
uniform float uDof;
uniform float uTintAmount;
uniform vec3 uNodeColor;
uniform vec3 uSignalA;

varying vec3 vColor;
varying float vAlpha;
varying float vBlur;

void main() {
  float r = aMeta.x;
  vec3 p = morphPosition(position, aCluster, aGrid, r);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec4 clip = projectionMatrix * mv;
  gl_Position = clip;

  float depth = max(-mv.z, 0.1);
  float visible = step(r, uDensity);
  float glow = pointerGlow(clip);
  // Shallow depth of field: out-of-focus nodes grow into soft bokeh discs.
  float blur = clamp(abs(depth - uFocusDist) * uDof, 0.0, 1.4);
  // A slow wave sweeping input → output, like activations in a forward pass.
  float wave = 0.5 + 0.5 * sin(uFlowTime * 1.1 - aMeta.z * 5.0);
  float shimmer = 0.86 + 0.14 * sin(uTime * (0.6 + r * 1.3) + r * 50.0);
  float hub = aMeta.w;

  float size = uSize * aMeta.y * (1.0 + blur * 1.8) * (1.0 + glow * 0.7) * mix(1.0, 0.7, uConverge);
  gl_PointSize = size * uPixelRatio * (12.0 / depth) * visible;

  float a = uIntensity * depthFog(depth) * shimmer * (0.72 + 0.28 * wave * (1.0 - 0.5 * uMorphGrid));
  a *= (1.0 + glow * 1.8) / (1.0 + blur * blur * 3.0);
  a *= mix(1.0, 0.16, uConverge);
  vAlpha = a * visible;
  vBlur = blur;

  vec3 c = mix(uNodeColor, aTint, uTintAmount * uMorphCluster);
  c = mix(c, uSignalA, clamp(glow * 0.8 + hub * 0.35 * wave, 0.0, 1.0));
  vColor = c;
}
`;

export const nodeFragment = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
varying float vBlur;

void main() {
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float d = dot(uv, uv);
  if (d > 1.0 || vAlpha < 0.003) discard;
  // Crisp core when in focus, a soft disc when blurred; always a gentle halo.
  float coreR = mix(0.08, 0.45, clamp(vBlur, 0.0, 1.0));
  float core = 1.0 - smoothstep(0.0, coreR, d);
  float halo = exp(-d * 4.5) * 0.42 * (1.0 - d);
  gl_FragColor = vec4(vColor, (core + halo) * vAlpha);
  #include <colorspace_fragment>
}
`;

/* ------------------------------------------------------------------------ */
/* Edges                                                                     */
/* ------------------------------------------------------------------------ */

export const edgeVertex = /* glsl */ `
${LATTICE_COMMON}
attribute vec3 aCluster;
attribute vec3 aGrid;
attribute float aRand;
attribute vec4 aEdge;   // maxRand of endpoints, sameCluster, sameTwin, layer (0..1)

uniform float uEdgeOpacity;
uniform vec3 uEdgeColor;
uniform vec3 uSignalA;

varying vec3 vColor;
varying float vAlpha;

void main() {
  vec3 p = morphPosition(position, aCluster, aGrid, aRand);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec4 clip = projectionMatrix * mv;
  gl_Position = clip;

  float depth = max(-mv.z, 0.1);
  float visible = step(aEdge.x, uDensity);
  // Links that would stretch between formations dissolve during a morph.
  float keep = mix(1.0, aEdge.y, smoothstep(0.0, 0.6, uMorphCluster))
             * mix(1.0, aEdge.z, smoothstep(0.0, 0.6, uMorphGrid));
  float glow = pointerGlow(clip);
  float wave = 0.5 + 0.5 * sin(uFlowTime * 1.1 - aEdge.w * 5.0);

  vAlpha = uEdgeOpacity * visible * keep * depthFog(depth) * (0.6 + 0.4 * wave)
         * (1.0 + glow * 2.4) * (1.0 - uConverge);
  vColor = mix(uEdgeColor, uSignalA, clamp(glow + wave * 0.15, 0.0, 1.0));
}
`;

export const edgeFragment = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;

void main() {
  if (vAlpha < 0.002) discard;
  gl_FragColor = vec4(vColor, vAlpha);
  #include <colorspace_fragment>
}
`;

/* ------------------------------------------------------------------------ */
/* Signal pulses — instanced points animated entirely in the vertex shader  */
/* ------------------------------------------------------------------------ */

export const pulseVertex = /* glsl */ `
${LATTICE_COMMON}
attribute vec3 aEnd;
attribute vec3 aClusterA;
attribute vec3 aClusterB;
attribute vec3 aGridA;
attribute vec3 aGridB;
attribute vec4 aParams; // speed (cycles / flow-second), phase, rand(start), rand(end)
attribute vec4 aExtra;  // tail index (0 = head), sameCluster, sameTwin, maxRand

uniform float uPulseSize;
uniform float uPulseIntensity;
uniform vec3 uSignalA;
uniform vec3 uSignalB;

varying vec3 vColor;
varying float vAlpha;

void main() {
  vec3 a = morphPosition(position, aClusterA, aGridA, aParams.z);
  vec3 b = morphPosition(aEnd, aClusterB, aGridB, aParams.w);

  // Travel for ~40% of each cycle, rest for the remainder; tail points lag the head.
  float cycle = fract(uFlowTime * aParams.x + aParams.y);
  float travel = cycle * 2.4 - aExtra.x * 0.045;
  float on = step(0.0, travel) * step(travel, 1.0);
  float t = clamp(travel, 0.0, 1.0);
  float e = t * t * (3.0 - 2.0 * t);
  vec3 p = mix(a, b, e);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec4 clip = projectionMatrix * mv;
  gl_Position = clip;

  float depth = max(-mv.z, 0.1);
  float fade = sin(3.14159265 * t);
  float visible = step(aExtra.w, uDensity);
  float keep = mix(1.0, aExtra.y, smoothstep(0.0, 0.6, uMorphCluster))
             * mix(1.0, aExtra.z, smoothstep(0.0, 0.6, uMorphGrid));
  float glow = pointerGlow(clip);

  float size = uPulseSize * (0.55 + 0.45 * fade) * (1.0 - aExtra.x * 0.22) * (1.0 + glow * 0.6);
  gl_PointSize = size * uPixelRatio * (12.0 / depth) * on * visible * step(0.001, keep);

  vAlpha = uPulseIntensity * fade * (1.0 - aExtra.x * 0.33) * on * visible * keep
         * depthFog(depth) * (1.0 + glow * 2.0) * (1.0 - 0.9 * uConverge);
  // Cyan → electric blue as the signal travels.
  vColor = mix(uSignalA, uSignalB, e);
}
`;

export const pulseFragment = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;

void main() {
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float d = dot(uv, uv);
  if (d > 1.0 || vAlpha < 0.003) discard;
  float core = 1.0 - smoothstep(0.0, 0.12, d);
  float glow = exp(-d * 5.0) * 0.6;
  gl_FragColor = vec4(mix(vColor, vec3(1.0), core * 0.35), (core + glow) * vAlpha);
  #include <colorspace_fragment>
}
`;

/* ------------------------------------------------------------------------ */
/* Converged "seed" — the single bright node of the contact section         */
/* ------------------------------------------------------------------------ */

export const seedVertex = /* glsl */ `
uniform float uSeedSize;
uniform float uPixelRatio;
uniform float uTime;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float breathe = 1.0 + 0.06 * sin(uTime * 1.3);
  gl_PointSize = uSeedSize * breathe * uPixelRatio * (12.0 / max(-mv.z, 0.1));
}
`;

export const seedFragment = /* glsl */ `
uniform vec3 uNodeColor;
uniform vec3 uSignalA;
uniform float uSeed;
void main() {
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float d = dot(uv, uv);
  if (d > 1.0 || uSeed < 0.003) discard;
  float core = 1.0 - smoothstep(0.0, 0.035, d);
  float inner = exp(-d * 14.0) * 0.55;
  float outer = exp(-d * 3.2) * 0.22 * (1.0 - d);
  vec3 c = mix(uSignalA, uNodeColor, core * 0.8 + inner * 0.3);
  gl_FragColor = vec4(c, (core + inner + outer) * uSeed);
  #include <colorspace_fragment>
}
`;

/* ------------------------------------------------------------------------ */
/* Skill constellation                                                       */
/* ------------------------------------------------------------------------ */

/** `count` = number of clusters (array size must be a compile-time constant). */
const constellationCommon = (count: number) => /* glsl */ `
#define CLUSTERS ${Math.max(1, count)}
uniform float uTime;
uniform float uGlow[CLUSTERS];
uniform float uFocus;      // 1 when some cluster is active
uniform float uIntensity;  // global fade-in
uniform float uPixelRatio;

attribute vec3 aOffset;    // satellite offset from its cluster core (0 for cores)
attribute vec4 aOrbit;     // orbit axis xyz (unit), angular speed
attribute vec4 aInfo;      // cluster index, kind (0 core / 1 satellite / 2 dust), level or line weight, phase

vec3 rotateAround(vec3 v, vec3 k, float a) {
  float c = cos(a);
  float s = sin(a);
  return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c);
}

float clusterGlow() {
  return uGlow[int(aInfo.x + 0.5)];
}

vec3 starPosition() {
  return position + rotateAround(aOffset, aOrbit.xyz, uTime * aOrbit.w + aInfo.w);
}
`;

export const constellationPointVertex = (count: number) => /* glsl */ `
${constellationCommon(count)}
uniform float uSize;
uniform vec3 uNodeColor;
uniform vec3 uSignalA;
uniform vec3 uSignalB;
varying vec3 vColor;
varying float vAlpha;

void main() {
  vec4 mv = modelViewMatrix * vec4(starPosition(), 1.0);
  gl_Position = projectionMatrix * mv;
  float isCore = 1.0 - step(0.5, aInfo.y);
  float isDust = step(1.5, aInfo.y);
  float g = clusterGlow() * (1.0 - isDust);
  float level = aInfo.z;
  // Inactive clusters dim while another one is in focus; background dust is unaffected.
  float dim = mix(1.0, 0.5, uFocus * (1.0 - g) * (1.0 - isDust));
  float size = uSize * mix(level, 2.1, isCore) * (1.0 + g * 0.45) * mix(1.0, 0.45, isDust);
  gl_PointSize = size * uPixelRatio * (10.0 / max(-mv.z, 0.1));
  float twinkle = 0.88 + 0.12 * sin(uTime * 1.7 + aInfo.w * 9.0);
  float alpha = mix(0.45 + 0.5 * level, 1.0, isCore) * (0.85 + g * 0.6);
  alpha = mix(alpha, 0.22 * level, isDust);
  vAlpha = uIntensity * dim * twinkle * alpha;
  vec3 sat = mix(uNodeColor, uSignalB, g * 0.35);
  vColor = mix(sat, mix(uSignalA, uNodeColor, g * 0.25), isCore);
}
`;

export const constellationPointFragment = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float d = dot(uv, uv);
  if (d > 1.0) discard;
  float core = 1.0 - smoothstep(0.0, 0.1, d);
  float halo = exp(-d * 4.0) * 0.45 * (1.0 - d);
  gl_FragColor = vec4(vColor, (core + halo) * vAlpha);
  #include <colorspace_fragment>
}
`;

/** Lines from each core to its satellites; the satellite end orbits with the star. */
export const constellationLineVertex = (count: number) => /* glsl */ `
${constellationCommon(count)}
uniform float uLineOpacity;
uniform vec3 uLineColor;
uniform vec3 uSignalA;
varying vec3 vColor;
varying float vAlpha;

void main() {
  vec4 mv = modelViewMatrix * vec4(starPosition(), 1.0);
  gl_Position = projectionMatrix * mv;
  float g = clusterGlow();
  float dim = mix(1.0, 0.5, uFocus * (1.0 - g));
  // aInfo.z is the line weight: 1 for core → skill links, fainter for core ↔ core links.
  vAlpha = uIntensity * uLineOpacity * dim * (1.0 + g * 2.2) * aInfo.z;
  vColor = mix(uLineColor, uSignalA, g * 0.6);
}
`;

export const constellationLineFragment = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  gl_FragColor = vec4(vColor, vAlpha);
  #include <colorspace_fragment>
}
`;
