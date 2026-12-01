/* The Monolith: a diagrid core of brushed-metal struts, frosted-glass cells and light filaments.
 * Requires lib.js (window.K). */
(function () {
  "use strict";
  const { V, PI, TAU } = K;

  function diagrid(rows, N, ry, rxz, twist, phase, wobble) {
    const out = [];
    for (let k = 0; k <= rows; k++) {
      const y = -ry * 0.94 + (2 * ry * 0.94 * k) / rows;
      const t = y / ry;
      const rad = rxz * Math.sqrt(Math.max(0.015, 1 - t * t)) * (1 + wobble * Math.sin(k * 1.7 + phase));
      const row = [];
      for (let i = 0; i < N; i++) {
        const a = ((i + 0.5 * (k % 2)) / N) * TAU + twist * k + phase;
        row.push([rad * Math.cos(a), y, rad * Math.sin(a)]);
      }
      out.push(row);
    }
    return out;
  }
  const nbrs = (G, k, i, N) =>
    k % 2 === 0 ? [G[k + 1][i], G[k + 1][(i - 1 + N) % N]] : [G[k + 1][i], G[k + 1][(i + 1) % N]];

  K.buildMonolith = (o = {}) => {
    const { seed = 11, rows = 16, N = 18, ry = 2.0, rxz = 1.3, cutAz = null, cutW = 0.6, cutY = [-1.1, 1.25], fils = 54, cables = 18, rings = true, spine = true } = o;
    const r = K.rng(seed);
    const struts = [];
    const panels = [];
    const filaments = [];
    const cut = (p) => {
      if (cutAz == null) return false;
      const a = Math.atan2(p[2], p[0]);
      const d = Math.abs((((a - cutAz + PI) % TAU) + TAU) % TAU - PI);
      return d < cutW && p[1] > cutY[0] && p[1] < cutY[1];
    };
    const add = (a, b, rad, kind = "outer") => {
      if (kind === "outer" && cut(V.mul(V.add(a, b), 0.5))) return;
      struts.push({ a, b, r: rad, kind });
    };

    // outer shell
    const O = diagrid(rows, N, ry, rxz, 0.035, 0, 0.045);
    for (let k = 0; k < rows; k++) {
      for (let i = 0; i < N; i++) {
        const p = O[k][i];
        const [n0, n1] = nbrs(O, k, i, N);
        add(p, n0, 0.022);
        add(p, n1, 0.022);
        if (k % 3 === 0) add(p, O[k][(i + 1) % N], 0.032);
        if (r() < 0.42) {
          const c = V.mul(V.add(V.add(p, n0), n1), 1 / 3);
          if (!cut(c)) panels.push({ pts: [p, n0, n1], kind: "outer" });
        }
        if (k > 0 && r() < 0.2) {
          const q = O[k][(i + 1) % N];
          const c = V.mul(V.add(V.add(p, q), n0), 1 / 3);
          if (!cut(c)) panels.push({ pts: [p, q, k % 2 === 0 ? n0 : n0], kind: "outer" });
        }
      }
    }
    for (let i = 0; i < N; i++) {
      add(O[rows][i], O[rows][(i + 1) % N], 0.03);
      add(O[rows][i], [0, ry * 1.0, 0], 0.02);
      add(O[0][i], [0, -ry * 1.0, 0], 0.02);
    }

    // inner shell (counter-twisted)
    const N2 = 11;
    const R2 = 10;
    const I = diagrid(R2, N2, 1.05, 0.62, -0.09, 0.4, 0.03);
    for (let k = 0; k < R2; k++) {
      for (let i = 0; i < N2; i++) {
        const p = I[k][i];
        const [n0, n1] = nbrs(I, k, i, N2);
        add(p, n0, 0.013, "inner");
        add(p, n1, 0.013, "inner");
        if (r() < 0.32) panels.push({ pts: [p, n0, n1], kind: "inner" });
      }
    }
    // radial spokes
    for (let s = 0; s < 26; s++) {
      const k = 1 + ((r() * (R2 - 1)) | 0);
      const i = (r() * N2) | 0;
      const p = I[k][i];
      const ko = Math.round(((p[1] + ry * 0.94) / (2 * ry * 0.94)) * rows);
      const az = Math.atan2(p[2], p[0]);
      let best = null;
      let bd = 9;
      for (let j = 0; j < N; j++) {
        const q = O[Math.max(0, Math.min(rows, ko))][j];
        const d = Math.abs(Math.atan2(q[2], q[0]) - az);
        if (d < bd) {
          bd = d;
          best = q;
        }
      }
      if (best) add(p, best, 0.009, "spoke");
    }

    // armillary rings
    if (rings) {
      const defs = [
        { R: 1.9, tx: 0.32, tz: 0.18, r: 0.03 },
        { R: 2.18, tx: -0.22, tz: -0.42, r: 0.026 },
        { R: 1.66, tx: 1.32, tz: 0.12, r: 0.022 },
      ];
      for (const d of defs) {
        const seg = 140;
        let prev = null;
        for (let s = 0; s <= seg; s++) {
          const a = (s / seg) * TAU;
          let p = [d.R * Math.cos(a), 0, d.R * Math.sin(a)];
          p = V.rotZ(V.rotX(p, d.tx), d.tz);
          if (prev) struts.push({ a: prev, b: p, r: d.r, kind: "ring" });
          prev = p;
        }
      }
    }
    // spine and suspension
    if (spine) {
      struts.push({ a: [0, ry, 0], b: [0, 9, 0], r: 0.07, kind: "spine" });
      struts.push({ a: [0, -ry, 0], b: [0, -2.75, 0], r: 0.05, kind: "spine" });
      for (let s = 0; s < 6; s++) {
        const a = (s / 6) * TAU + 0.3;
        const k = rows - 3;
        const p = O[k][(Math.round((a / TAU) * N) + N) % N];
        struts.push({ a: p, b: [Math.cos(a) * 3.2, 9, Math.sin(a) * 3.2], r: 0.008, kind: "cable" });
      }
    }

    // filaments: inner nodes -> outer nodes through the core
    const palette = () => {
      const x = r();
      return x < 0.78 ? K.P.cyan : x < 0.9 ? K.P.violet : x < 0.96 ? K.P.amber : K.P.ivory;
    };
    for (let f = 0; f < fils; f++) {
      const a = I[(r() * (R2 + 1)) | 0][(r() * N2) | 0];
      const b = O[2 + ((r() * (rows - 3)) | 0)][(r() * N) | 0];
      const c1 = V.add(V.mul(a, -0.2), [K.gauss(r) * 0.3, K.gauss(r) * 0.3, K.gauss(r) * 0.3]);
      const c2 = V.add(V.lerp(b, a, 0.45), [K.gauss(r) * 0.4, K.gauss(r) * 0.5, K.gauss(r) * 0.4]);
      filaments.push({ p: [a, c1, c2, b], color: palette(), w: 0.006 + r() * 0.006, pulses: 1 + ((r() * 2.4) | 0), i: 0.6 + r() * 0.5, seed: r() });
    }
    // neural loops around the core
    for (let f = 0; f < 22; f++) {
      const rnd = () => V.mul(V.norm([K.gauss(r), K.gauss(r) * 1.3, K.gauss(r)]), 0.18 + r() * 0.35);
      filaments.push({ p: [rnd(), rnd(), rnd(), rnd()], color: r() < 0.85 ? K.P.cyan : K.P.violet, w: 0.004, pulses: 1, i: 0.9, seed: r() });
    }
    // cables hanging into the fog
    for (let f = 0; f < cables; f++) {
      const p = O[1 + ((r() * 3) | 0)][(r() * N) | 0];
      const end = [p[0] * (1.1 + r() * 0.5), -3.2 - r() * 1.4, p[2] * (1.1 + r() * 0.5)];
      filaments.push({ p: [p, V.add(p, [0, -0.6, 0]), V.add(end, [0, 0.8, 0]), end], color: r() < 0.7 ? K.P.cobalt : K.P.cyan, w: 0.004, pulses: r() < 0.5 ? 1 : 0, i: 0.35, seed: r() });
    }
    return { struts, panels, filaments };
  };

  K.renderMonolith = (ctx, em, cam, geo, o = {}) => {
    const {
      keyDir = V.norm([-0.55, 0.8, 0.35]),
      fogNear = 5,
      fogFar = 14,
      fogMax = 0.82,
      fogColor = K.P.fog,
      coreColor = K.P.cyan,
      coreR = 0.5,
      coreI = 1,
      snapBlur = 14,
      lightScreen = [-0.6, -0.8],
      filI = 1,
      panelI = 1,
      seed = 5,
      rimK = 0.9,
    } = o;
    const W = ctx.canvas.width;
    const px = W / 2400;
    const zc = cam.depth([0, 0, 0]);
    const fogAt = (z) => fogMax * K.smooth(fogNear, fogFar, z);
    const r = K.rng(seed);
    const prims = [];

    for (const s of geo.struts) {
      const len = V.len(V.sub(s.b, s.a));
      const n = Math.max(1, Math.ceil(len / 0.45));
      const e = V.norm(V.sub(s.b, s.a));
      const shade = (p) => {
        const v = V.norm(V.sub(cam.pos, p));
        const d2 = V.dot(p, p);
        const lc = V.norm(V.mul(p, -1));
        const sk = K.cylSpec(e, keyDir, v, 34);
        const sc = (K.cylSpec(e, lc, v, 16) * 1.1) / (1 + d2 * 0.7);
        const spec = Math.min(1, 0.06 + sk * 0.9 + sc * 0.35 * coreI);
        const rim = Math.min(1, (K.cylDiff(e, lc) * rimK * coreI) / (1 + d2 * 0.9));
        return [spec, rim];
      };
      for (let q = 0; q < n; q++) {
        const a = V.lerp(s.a, s.b, q / n);
        const b = V.lerp(s.a, s.b, (q + 1) / n);
        const seg = cam.segment(a, b);
        if (!seg) continue;
        const z = (seg[0].z + seg[1].z) / 2;
        const [sa, ra] = shade(a);
        const [sb, rb] = shade(b);
        const diffuse = K.cylDiff(e, keyDir);
        const kindScale = s.kind === "cable" ? 0.5 : 1;
        prims.push({
          z,
          draw: () =>
            K.strut(ctx, seg[0], seg[1], {
              r: s.r,
              spec: [sa * kindScale, sb * kindScale],
              rimA: [ra * 0.75, rb * 0.75],
              diffuse,
              fog: fogAt(z),
              fogColor,
              em,
              light: lightScreen,
              rim: coreColor,
              minW: 0.8 * px,
            }),
        });
      }
    }

    for (const p of geo.panels) {
      const pp = p.pts.map((q) => cam.project(q));
      if (pp.some((q) => !q)) continue;
      const z = (pp[0].z + pp[1].z + pp[2].z) / 3;
      const nrm = V.norm(V.cross(V.sub(p.pts[1], p.pts[0]), V.sub(p.pts[2], p.pts[0])));
      const c = V.mul(V.add(V.add(p.pts[0], p.pts[1]), p.pts[2]), 1 / 3);
      const v = V.norm(V.sub(cam.pos, c));
      const facing = Math.abs(V.dot(nrm, v));
      const fres = Math.pow(1 - facing, 2);
      const f = 1 - fogAt(z);
      const coreNear = 1 / (1 + V.dot(c, c) * 0.8);
      prims.push({
        z,
        panel: true,
        draw: (snap) =>
          K.frost(ctx, pp, z < zc ? snap : null, {
            tint: K.mix(K.P.cobalt, coreColor, 0.4 + coreNear * 0.6),
            tintA: (0.05 + 0.2 * fres + 0.12 * coreNear) * f * panelI,
            a: 0.94,
            edgeA: (0.1 + 0.55 * fres) * f * panelI,
            irid: 0.28,
          }),
      });
    }

    for (const fl of geo.filaments) {
      const S = 48;
      const pts = [];
      for (let k = 0; k <= S; k++) pts.push(cam.project(K.bez3(...fl.p, k / S)));
      const chunk = 6;
      for (let k = 0; k < S; k += chunk) {
        const part = pts.slice(k, k + chunk + 1).filter(Boolean);
        if (part.length < 2) continue;
        const z = part.reduce((s, q) => s + q.z, 0) / part.length;
        const sc = part.reduce((s, q) => s + q.s, 0) / part.length;
        const f = 1 - fogAt(z);
        prims.push({
          z,
          draw: () =>
            K.glow([ctx, em], part, {
              color: fl.color,
              width: K.clamp(fl.w * sc, 0.7 * px, 5 * px),
              a: fl.i * f * filI,
              layers: [[6, 0.05], [2.6, 0.2], [1, 0.75]],
            }),
        });
      }
      for (let pI = 0; pI < fl.pulses; pI++) {
        const t = (fl.seed * 7.31 + pI * 0.37 + r() * 0.2) % 1;
        const k = Math.max(2, Math.floor(t * S));
        const head = pts[k];
        if (!head) continue;
        const tail = pts.slice(Math.max(0, k - 7), k + 1).filter(Boolean);
        const f = 1 - fogAt(head.z);
        prims.push({
          z: head.z - 0.01,
          draw: () => {
            K.glow([ctx, em], tail, { color: fl.color, width: Math.max(1 * px, fl.w * head.s * 1.6), a: 0.9 * f * filI, layers: [[4, 0.12], [1.5, 0.5], [0.8, 1]] });
            K.dot([ctx, em], head.x, head.y, Math.max(5 * px, 0.06 * head.s), fl.color, 0.9 * f * filI);
          },
        });
      }
    }

    prims.sort((a, b) => b.z - a.z);
    const far = prims.filter((p) => p.z >= zc);
    const near = prims.filter((p) => p.z < zc);
    for (const p of far) p.draw(null);

    // the core
    const pc = cam.project([0, 0, 0]);
    if (pc) {
      const R = coreR * pc.s;
      [ctx, em].forEach((c, idx) => {
        const m = idx ? 0.35 : 1;
        K.radial(c, pc.x, pc.y, R * 4.5, [
          [0, "#ffffff", 0.95 * coreI * m],
          [0.04, K.mix(coreColor, "#ffffff", 0.6), 0.8 * coreI * m],
          [0.12, coreColor, 0.38 * coreI * m],
          [0.35, K.P.cobalt, 0.12 * coreI * m],
          [1, K.P.cobalt, 0],
        ]);
      });
    }
    const snap = K.snapshot(ctx.canvas, snapBlur * px, 0.5);
    for (const p of near) p.draw(snap);
    return { pc, zc };
  };

  /** Distant architectural pillar silhouettes for scale. */
  K.pillars = (ctx, cam, list, o = {}) => {
    const { fogColor = K.P.fog, top = 10, bottom = -3.2 } = o;
    for (const pl of list) {
      const { x, z, w = 0.5, f = 0.8 } = pl;
      const pts = [
        [x - w, bottom, z],
        [x + w, bottom, z],
        [x + w, top, z],
        [x - w, top, z],
      ].map((p) => cam.project(p));
      if (pts.some((p) => !p)) continue;
      const gr = ctx.createLinearGradient(0, pts[2].y, 0, pts[0].y);
      gr.addColorStop(0, K.rgba(K.mix("#0b111c", fogColor, f), 0));
      gr.addColorStop(0.35, K.rgba(K.mix("#0b111c", fogColor, f), 0.55));
      gr.addColorStop(0.8, K.rgba(K.mix("#0d1422", fogColor, f), 0.5));
      gr.addColorStop(1, K.rgba(fogColor, 0));
      ctx.fillStyle = gr;
      K.poly(ctx, pts);
      ctx.closePath();
      ctx.fill();
      // lit edge
      ctx.strokeStyle = K.rgba(K.P.silver, 0.035 * (1 - f));
      ctx.lineWidth = Math.max(1, (ctx.canvas.width / 2400) * 1.2);
      K.line(ctx, pts[1], pts[2]);
    }
  };
})();
