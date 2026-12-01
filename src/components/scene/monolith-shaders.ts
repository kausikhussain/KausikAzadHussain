/**
 * Shaders for the Monolith. All of them do their own exponential fog (matching
 * scene.fog for the metal) so additive glows fade into the atmosphere correctly.
 */
import * as THREE from "three";

const FOG = /* glsl */ `
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  float fogKeep(float depth) {
    float d = uFogDensity * depth;
    return exp(-d * d);
  }
`;

const NOISE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
`;

const fogUniforms = () => ({
  uFogColor: { value: new THREE.Color("#05070d") },
  uFogDensity: { value: 0.035 },
});

/* ------------------------------------------------------------------------------------------------
 * Glass cells: frosted body, bright bevel edges, thin-film iridescence on the fresnel rim,
 * a key-light glint, and a faint internal signal in "lit" cells. Instanced.
 * ----------------------------------------------------------------------------------------------*/

export function createGlassMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...fogUniforms(),
      uTime: { value: 0 },
      uExposure: { value: 1 },
      uKeyDir: { value: new THREE.Vector3(-0.5, 0.6, 0.6).normalize() },
      uKeyColor: { value: new THREE.Color("#ffffff") },
      uTint: { value: new THREE.Color("#9fb4d8") },
      uEdge: { value: new THREE.Color("#dfe8ff") },
      uSignal: { value: new THREE.Color("#4cc9ff") },
      uLit: { value: 1 },
      uAdditive: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      attribute float aLit;
      varying vec3 vN;
      varying vec3 vView;
      varying vec2 vUv;
      varying float vSeed;
      varying float vLitCell;
      varying float vDepth;
      void main() {
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        vView = normalize(cameraPosition - wp.xyz);
        vec4 mv = viewMatrix * wp;
        vDepth = -mv.z;
        vUv = uv;
        vSeed = aSeed;
        vLitCell = aLit;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uExposure;
      uniform vec3 uKeyDir;
      uniform vec3 uKeyColor;
      uniform vec3 uTint;
      uniform vec3 uEdge;
      uniform vec3 uSignal;
      uniform float uLit;
      uniform float uAdditive;
      varying vec3 vN;
      varying vec3 vView;
      varying vec2 vUv;
      varying float vSeed;
      varying float vLitCell;
      varying float vDepth;
      ${FOG}
      void main() {
        vec3 n = normalize(vN);
        if (!gl_FrontFacing) n = -n;
        float facing = abs(dot(n, vView));
        float fres = pow(1.0 - facing, 2.4);
        vec2 e = abs(vUv - 0.5) * 2.0;
        float edge = smoothstep(0.84, 0.99, max(e.x, e.y));
        // Thin-film iridescence, only on the rim and bevels.
        vec3 film = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + fres * 1.3 + vSeed * 0.6));
        float spec = pow(max(dot(reflect(-uKeyDir, n), vView), 0.0), 28.0);
        float pulse = 0.5 + 0.5 * sin(uTime * 1.1 + vSeed * 31.0);
        vec3 col = uTint * (0.035 + 0.22 * fres);
        col += mix(uEdge, film, 0.5 * fres + 0.2) * edge * (0.28 + 0.9 * fres);
        col += film * fres * 0.18;
        col += uKeyColor * spec * 1.4;
        col *= uExposure;
        col += uSignal * vLitCell * uLit * (0.22 + 0.9 * pulse * pulse) * (0.5 + 0.5 * edge + 0.4 * (1.0 - fres));
        float alpha = clamp(0.06 + fres * 0.4 + edge * 0.55 + spec, 0.0, 1.0);
        float keep = fogKeep(vDepth);
        if (uAdditive > 0.5) {
          gl_FragColor = vec4(col * alpha * keep, 1.0);
        } else {
          gl_FragColor = vec4(mix(uFogColor, col, keep), alpha * keep);
        }
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

/* ------------------------------------------------------------------------------------------------
 * Neural filaments: faint fibres carrying bright emissive pulses (HDR, so they bloom).
 * Fibres near the pointer brighten.
 * ----------------------------------------------------------------------------------------------*/

export function createFilamentMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...fogUniforms(),
      uFlowTime: { value: 0 },
      uIntensity: { value: 1 },
      uColorA: { value: new THREE.Color("#4cc9ff") },
      uColorB: { value: new THREE.Color("#3d6bff") },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uPointerActive: { value: 0 },
      uAspect: { value: 1.6 },
      uAdditive: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute float aT;
      attribute float aSeed;
      uniform vec2 uPointer;
      uniform float uPointerActive;
      uniform float uAspect;
      varying float vT;
      varying float vSeed;
      varying float vGlow;
      varying float vDepth;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vec4 mv = viewMatrix * wp;
        vec4 clip = projectionMatrix * mv;
        vec2 ndc = clip.xy / max(clip.w, 0.0001);
        vec2 d = (ndc - uPointer) * vec2(uAspect, 1.0);
        vGlow = uPointerActive * exp(-dot(d, d) * 6.0);
        vT = aT;
        vSeed = aSeed;
        vDepth = -mv.z;
        gl_Position = clip;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uFlowTime;
      uniform float uIntensity;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uAdditive;
      varying float vT;
      varying float vSeed;
      varying float vGlow;
      varying float vDepth;
      ${FOG}
      float pulseAt(float head) {
        float d = head - vT;
        d = d - floor(d);
        return exp(-d * 22.0) * smoothstep(0.0, 0.004, d + 0.004);
      }
      void main() {
        float speed = 0.09 + vSeed * 0.08;
        float head = fract(uFlowTime * speed + vSeed * 7.0);
        float p = pulseAt(head) + 0.6 * pulseAt(fract(head + 0.5));
        vec3 base = mix(uColorA, uColorB, vT);
        float b = 0.16 + vGlow * 0.9;
        vec3 col = base * b + (base * 2.6 + vec3(0.6)) * p * (1.0 + vGlow);
        col *= uIntensity * fogKeep(vDepth);
        if (uAdditive > 0.5) {
          gl_FragColor = vec4(col, 1.0);
        } else {
          float a = clamp(0.25 + p + vGlow * 0.4, 0.0, 1.0) * uIntensity * fogKeep(vDepth);
          gl_FragColor = vec4(base, clamp(a, 0.0, 1.0));
        }
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

/* ------------------------------------------------------------------------------------------------
 * Particles: soft sprites drifting slowly upward; brighter where a light shaft passes through.
 * ----------------------------------------------------------------------------------------------*/

export function createParticleMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...fogUniforms(),
      uTime: { value: 0 },
      uIntensity: { value: 1 },
      uPixelRatio: { value: 1 },
      uSize: { value: 26 },
      uColor: { value: new THREE.Color("#ece8df") },
      uSignal: { value: new THREE.Color("#4cc9ff") },
      uShaftOrigin: { value: new THREE.Vector3(-7, 11, -3) },
      uShaftDir: { value: new THREE.Vector3(0.48, -0.85, 0.2) },
      uShaftRadius: { value: 3.6 },
      uShaftLength: { value: 22 },
      uAdditive: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uSize;
      uniform vec3 uShaftOrigin;
      uniform vec3 uShaftDir;
      uniform float uShaftRadius;
      uniform float uShaftLength;
      varying float vLight;
      varying float vSeed;
      varying float vDepth;
      void main() {
        vec3 p = position;
        float t = uTime * (0.05 + aSeed * 0.05);
        p.x += sin(t + aSeed * 40.0) * 0.6;
        p.z += cos(t * 0.8 + aSeed * 23.0) * 0.6;
        p.y = mod(p.y + uTime * (0.04 + aSeed * 0.06) + 6.0, 13.0) - 6.0;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vec3 rel = wp.xyz - uShaftOrigin;
        float along = dot(rel, uShaftDir);
        float radius = uShaftRadius * clamp(along / uShaftLength, 0.05, 1.0);
        float off = length(rel - uShaftDir * along);
        vLight = (1.0 - smoothstep(0.0, radius, off)) * step(0.0, along);
        vec4 mv = viewMatrix * wp;
        vDepth = -mv.z;
        vSeed = aSeed;
        gl_PointSize = uSize * uPixelRatio * (0.35 + aSeed * 0.9) / max(vDepth, 0.5);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      uniform vec3 uColor;
      uniform vec3 uSignal;
      uniform float uAdditive;
      varying float vLight;
      varying float vSeed;
      varying float vDepth;
      ${FOG}
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float r = dot(c, c) * 4.0;
        float a = exp(-r * 4.0) * (1.0 - smoothstep(0.7, 1.0, r));
        float glint = step(0.93, vSeed);
        vec3 col = mix(uColor, uSignal, glint * 0.8);
        float b = (0.16 + vLight * 1.1 + glint * 0.5) * uIntensity * fogKeep(vDepth * 0.7);
        if (uAdditive > 0.5) gl_FragColor = vec4(col * a * b, 1.0);
        else gl_FragColor = vec4(col * 0.5, a * b * 0.6);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

/* ------------------------------------------------------------------------------------------------
 * Light shafts: additive cones, soft at their silhouette, with slow drifting noise (fake volumetrics).
 * Geometry convention: apex at the origin, beam along −Y (see monolith.tsx).
 * ----------------------------------------------------------------------------------------------*/

export function createShaftMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...fogUniforms(),
      uTime: { value: 0 },
      uStrength: { value: 1 },
      uColor: { value: new THREE.Color("#b9d4ff") },
      uLength: { value: 22 },
    },
    vertexShader: /* glsl */ `
      uniform float uLength;
      varying vec3 vN;
      varying vec3 vView;
      varying float vAlong;
      varying float vAround;
      varying float vDepth;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vView = normalize(cameraPosition - wp.xyz);
        vAlong = clamp(-position.y / uLength, 0.0, 1.0);
        vAround = uv.x;
        vec4 mv = viewMatrix * wp;
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uStrength;
      uniform vec3 uColor;
      varying vec3 vN;
      varying vec3 vView;
      varying float vAlong;
      varying float vAround;
      varying float vDepth;
      ${FOG}
      ${NOISE}
      void main() {
        float facing = abs(dot(normalize(vN), vView));
        float soft = pow(facing, 2.2);
        float along = smoothstep(0.0, 0.18, vAlong) * (1.0 - smoothstep(0.5, 1.0, vAlong));
        float n = vnoise(vec2(vAround * 14.0 + uTime * 0.05, vAlong * 4.0 - uTime * 0.08));
        n = 0.55 + 0.45 * n;
        float a = soft * along * n * uStrength * 0.11;
        a *= mix(1.0, fogKeep(vDepth), 0.5);
        gl_FragColor = vec4(uColor * a, 1.0);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

/* ------------------------------------------------------------------------------------------------
 * Core node: the luminous heart (and the contact finale). A soft HDR sprite.
 * ----------------------------------------------------------------------------------------------*/

export function createHaloMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uIntensity: { value: 1 },
      uColor: { value: new THREE.Color("#4cc9ff") },
      uPixelRatio: { value: 1 },
      uSize: { value: 260 },
    },
    vertexShader: /* glsl */ `
      uniform float uPixelRatio;
      uniform float uSize;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = uSize * uPixelRatio / max(-mv.z, 0.5);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      uniform vec3 uColor;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float r = length(c) * 2.0;
        float core = exp(-r * r * 60.0);
        float halo = exp(-r * r * 6.0) * (1.0 - smoothstep(0.8, 1.0, r));
        vec3 col = (uColor * halo * 0.9 + vec3(1.0) * core * 2.5) * uIntensity;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

export type FogUniforms = ReturnType<typeof fogUniforms>;
