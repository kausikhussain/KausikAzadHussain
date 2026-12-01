/* Monolith Observatory art kit.
 * Canvas2D only, fully deterministic (seeded). Never draws text.
 * Loaded by the generator pages in this folder; rendered headlessly by ../render-art.mjs.
 */
(function (g) {
  "use strict";
  const K = {};
  const PI = Math.PI;
  const TAU = PI * 2;
  K.PI = PI;
  K.TAU = TAU;

  K.P = {
    bg: "#05070d",
    navy: "#0a1222",
    deep: "#070b16",
    charcoal: "#151a22",
    metal: "#232a35",
    silver: "#b9c2cf",
    ivory: "#f2ede4",
    cyan: "#4cc9ff",
    cobalt: "#2f56ff",
    violet: "#8b7bff",
    amber: "#ff9a5c",
    fog: "#0e1a2e",
  };

  // ---------- colour ----------
  K.hex = (h) => {
    if (Array.isArray(h)) return h;
    h = h.replace("#", "");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  };
  K.rgba = (c, a = 1) => {
    const [r, gg, b] = K.hex(c);
    return `rgba(${Math.round(r)},${Math.round(gg)},${Math.round(b)},${Math.max(0, Math.min(1, a)).toFixed(4)})`;
  };
  K.mix = (a, b, t) => {
    a = K.hex(a);
    b = K.hex(b);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  };
  K.scale = (c, s) => {
    c = K.hex(c);
    return [c[0] * s, c[1] * s, c[2] * s];
  };
  K.ramp = (stops, t) => {
    // stops: [[t, color], ...] sorted
    t = K.clamp(t);
    for (let i = 1; i < stops.length; i++) {
      if (t <= stops[i][0]) {
        const [t0, c0] = stops[i - 1];
        const [t1, c1] = stops[i];
        return K.mix(c0, c1, (t - t0) / (t1 - t0 || 1));
      }
    }
    return K.hex(stops[stops.length - 1][1]);
  };

  // ---------- math ----------
  K.clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  K.lerp = (a, b, t) => a + (b - a) * t;
  K.smooth = (e0, e1, x) => {
    const t = K.clamp((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };
  K.rng = (seed) => {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  K.gauss = (r) => (r() + r() + r() + r() - 2) / 2;

  const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: (a) => Math.hypot(a[0], a[1], a[2]),
    norm: (a) => {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
    rotY: (p, a) => [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)],
    rotX: (p, a) => [p[0], p[1] * Math.cos(a) - p[2] * Math.sin(a), p[1] * Math.sin(a) + p[2] * Math.cos(a)],
    rotZ: (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a), p[2]],
  };
  K.V = V;
  K.bez3 = (a, b, c, d, t) => {
    const u = 1 - t;
    return [0, 1, 2].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]);
  };

  // ---------- noise (Perlin, optional period for tiling) ----------
  K.noise = (seed) => {
    const r = K.rng(seed * 7919 + 13);
    const base = [];
    for (let i = 0; i < 256; i++) base.push(i);
    for (let i = 255; i > 0; i--) {
      const j = (r() * (i + 1)) | 0;
      [base[i], base[j]] = [base[j], base[i]];
    }
    const p = new Uint16Array(512);
    for (let i = 0; i < 512; i++) p[i] = base[i & 255];
    const gx = new Float32Array(256);
    const gy = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const a = r() * TAU;
      gx[i] = Math.cos(a);
      gy[i] = Math.sin(a);
    }
    const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
    const wrap = (v, per) => (per ? ((v % per) + per) % per : v);
    function n2(x, y, px = 0, py = 0) {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const xf = x - xi;
      const yf = y - yi;
      const x0 = wrap(xi, px) & 255;
      const x1 = wrap(xi + 1, px) & 255;
      const y0 = wrap(yi, py) & 255;
      const y1 = wrap(yi + 1, py) & 255;
      const h00 = p[p[x0] + y0];
      const h10 = p[p[x1] + y0];
      const h01 = p[p[x0] + y1];
      const h11 = p[p[x1] + y1];
      const u = fade(xf);
      const v = fade(yf);
      const n00 = gx[h00] * xf + gy[h00] * yf;
      const n10 = gx[h10] * (xf - 1) + gy[h10] * yf;
      const n01 = gx[h01] * xf + gy[h01] * (yf - 1);
      const n11 = gx[h11] * (xf - 1) + gy[h11] * (yf - 1);
      const a = n00 + (n10 - n00) * u;
      const b = n01 + (n11 - n01) * u;
      return (a + (b - a) * v) * 1.414;
    }
    function fbm(x, y, oct = 5, lac = 2, gain = 0.5, px = 0, py = 0) {
      let a = 1;
      let f = 1;
      let s = 0;
      let n = 0;
      for (let i = 0; i < oct; i++) {
        s += a * n2(x * f, y * f, px * f, py * f);
        n += a;
        a *= gain;
        f *= lac;
      }
      return s / n;
    }
    return { n2, fbm };
  };

  // ---------- canvas ----------
  K.canvas = (w, h) => {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  };
  K.stage = (w, h) => {
    const c = K.canvas(w, h);
    c.id = "art";
    document.body.style.margin = "0";
    document.body.style.background = "#000";
    document.body.appendChild(c);
    return c;
  };
  K.params = () => {
    const q = new URLSearchParams(location.search);
    return { piece: q.get("piece"), w: +(q.get("w") || 2400), h: +(q.get("h") || 1350), seed: +(q.get("seed") || 1) };
  };
  K.done = () => {
    g.__ART_DONE = true;
  };
  K.line = (ctx, a, b) => {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  };
  K.poly = (ctx, pts) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  };
  K.radial = (ctx, x, y, r, stops, comp = "lighter") => {
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    for (const [t, c, a] of stops) gr.addColorStop(t, K.rgba(c, a));
    ctx.save();
    ctx.globalCompositeOperation = comp;
    ctx.fillStyle = gr;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  };
  K.background = (ctx, top, bottom, mid) => {
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, K.rgba(top));
    if (mid) gr.addColorStop(mid[0], K.rgba(mid[1]));
    gr.addColorStop(1, K.rgba(bottom));
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
  };

  // ---------- camera ----------
  K.camera = (o) => {
    const { pos, target, up = [0, 1, 0], fov = 40, W, H, shift = [0, 0], near = 0.05 } = o;
    const f = V.norm(V.sub(target, pos));
    const r = V.norm(V.cross(f, up));
    const u = V.cross(r, f);
    const fl = H / 2 / Math.tan((fov * PI) / 360);
    const cx = W / 2 + shift[0] * W;
    const cy = H / 2 + shift[1] * H;
    const view = (p) => {
      const d = V.sub(p, pos);
      return [V.dot(d, r), V.dot(d, u), V.dot(d, f)];
    };
    const proj = (v) => ({ x: cx + (v[0] * fl) / v[2], y: cy - (v[1] * fl) / v[2], z: v[2], s: fl / v[2] });
    return {
      pos,
      f,
      r,
      u,
      fl,
      W,
      H,
      view,
      project(p) {
        const v = view(p);
        return v[2] > near ? proj(v) : null;
      },
      segment(a, b) {
        let va = view(a);
        let vb = view(b);
        if (va[2] <= near && vb[2] <= near) return null;
        if (va[2] <= near) va = V.lerp(va, vb, (near - va[2]) / (vb[2] - va[2]) + 1e-4);
        else if (vb[2] <= near) vb = V.lerp(vb, va, (near - vb[2]) / (va[2] - vb[2]) + 1e-4);
        return [proj(va), proj(vb)];
      },
      depth: (p) => view(p)[2],
    };
  };

  // ---------- light & atmosphere ----------
  /** Additive multi-scale bloom of an emissive layer onto ctx. */
  K.bloom = (ctx, src, passes = [[0.25, 3, 0.85], [0.125, 5, 0.75], [0.0625, 7, 0.7], [0.03125, 6, 0.6]]) => {
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    for (const [s, b, a] of passes) {
      const c = K.canvas(W * s, H * s);
      const x = c.getContext("2d");
      x.imageSmoothingQuality = "high";
      x.filter = `blur(${b}px)`;
      x.drawImage(src, 0, 0, c.width, c.height);
      // second blur pass at same scale to kill upscale artefacts
      const c2 = K.canvas(c.width, c.height);
      const x2 = c2.getContext("2d");
      x2.filter = `blur(${Math.max(1, b * 0.6)}px)`;
      x2.drawImage(c, 0, 0);
      ctx.globalAlpha = a;
      ctx.drawImage(c2, 0, 0, W, H);
    }
    ctx.restore();
  };

  /** Low-res fbm fog volume, upscaled smoothly. Returns the low-res canvas. */
  K.fog = (ctx, o = {}) => {
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const {
      seed = 1,
      scale = 2,
      stretch = 2.4,
      color = K.P.fog,
      alpha = 0.6,
      lo = -0.2,
      hi = 0.55,
      mask = null,
      res = 6,
      blur = 3,
      comp = "source-over",
      lights = [],
      warp = 1.4,
      offset = [0, 0],
    } = o;
    const fw = Math.ceil(W / res);
    const fh = Math.ceil(H / res);
    const c = K.canvas(fw, fh);
    const x = c.getContext("2d");
    const img = x.createImageData(fw, fh);
    const N = K.noise(seed);
    const col = K.hex(color);
    const asp = W / H;
    const L = lights.map((l) => ({ ...l, c: K.hex(l.color) }));
    for (let j = 0; j < fh; j++) {
      for (let i = 0; i < fw; i++) {
        const u = (i / fw) * asp + offset[0];
        const v = j / fh + offset[1];
        const q = N.fbm(u * scale, v * scale * stretch, 3);
        let d = N.fbm(u * scale + q * warp + 3.1, v * scale * stretch + q * warp * 0.6, 5);
        d = K.smooth(lo, hi, d);
        if (mask) d *= mask(i / fw, j / fh);
        let rr = col[0];
        let gg = col[1];
        let bb = col[2];
        for (const l of L) {
          const dx = (i / fw - l.x) * asp;
          const dy = j / fh - l.y;
          const e = Math.exp(-(dx * dx + dy * dy) / (l.r * l.r)) * l.k;
          rr += (l.c[0] - rr) * Math.min(1, e);
          gg += (l.c[1] - gg) * Math.min(1, e);
          bb += (l.c[2] - bb) * Math.min(1, e);
        }
        const k = 4 * (j * fw + i);
        img.data[k] = rr;
        img.data[k + 1] = gg;
        img.data[k + 2] = bb;
        img.data[k + 3] = d * alpha * 255;
      }
    }
    x.putImageData(img, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = comp;
    ctx.imageSmoothingQuality = "high";
    ctx.filter = `blur(${blur}px)`;
    ctx.drawImage(c, 0, 0, W, H);
    ctx.restore();
    return c;
  };

  /** Full-size alpha mask with fbm breakup (white RGB). */
  K.noiseMask = (W, H, seed, min = 0.25, scale = 3, stretch = 1, angle = 0) => {
    const fw = Math.ceil(W / 8);
    const fh = Math.ceil(H / 8);
    const c = K.canvas(fw, fh);
    const x = c.getContext("2d");
    const img = x.createImageData(fw, fh);
    const N = K.noise(seed);
    const asp = W / H;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    for (let j = 0; j < fh; j++) {
      for (let i = 0; i < fw; i++) {
        const u0 = (i / fw) * asp;
        const v0 = j / fh;
        const u = u0 * ca - v0 * sa;
        const v = u0 * sa + v0 * ca;
        const d = N.fbm(u * scale, v * scale * stretch, 4);
        const k = 4 * (j * fw + i);
        img.data[k] = img.data[k + 1] = img.data[k + 2] = 255;
        img.data[k + 3] = K.lerp(min, 1, K.smooth(-0.35, 0.45, d)) * 255;
      }
    }
    x.putImageData(img, 0, 0);
    const out = K.canvas(W, H);
    const ox = out.getContext("2d");
    ox.imageSmoothingQuality = "high";
    ox.filter = "blur(6px)";
    ox.drawImage(c, 0, 0, W, H);
    return out;
  };

  /** Volumetric light shafts from an origin. Returns the shaft layer (for motes). */
  K.shafts = (ctx, o) => {
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const { ox, oy, beams, color = "#cfe3ff", blur = W / 110, maskSeed = 7, maskMin = 0.2, maskAngle = 0, strength = 1 } = o;
    const L = K.canvas(W, H);
    const x = L.getContext("2d");
    x.globalCompositeOperation = "lighter";
    for (const b of beams) {
      const sx = b.ox ?? ox;
      const sy = b.oy ?? oy;
      const dx = Math.cos(b.ang);
      const dy = Math.sin(b.ang);
      const nx = -dy;
      const ny = dx;
      const w1 = b.w0 + 2 * b.len * Math.tan(b.spread);
      const ex = sx + dx * b.len;
      const ey = sy + dy * b.len;
      const gr = x.createLinearGradient(sx, sy, ex, ey);
      const c = b.color || color;
      gr.addColorStop(0, K.rgba(c, b.a * strength));
      gr.addColorStop(0.35, K.rgba(c, b.a * 0.55 * strength));
      gr.addColorStop(1, K.rgba(c, 0));
      x.fillStyle = gr;
      x.beginPath();
      x.moveTo(sx + (nx * b.w0) / 2, sy + (ny * b.w0) / 2);
      x.lineTo(ex + (nx * w1) / 2, ey + (ny * w1) / 2);
      x.lineTo(ex - (nx * w1) / 2, ey - (ny * w1) / 2);
      x.lineTo(sx - (nx * b.w0) / 2, sy - (ny * b.w0) / 2);
      x.closePath();
      x.fill();
    }
    if (maskSeed) {
      x.globalCompositeOperation = "destination-in";
      x.drawImage(K.noiseMask(W, H, maskSeed, maskMin, 2.2, 0.35, maskAngle), 0, 0);
    }
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.filter = `blur(${blur}px)`;
    ctx.drawImage(L, 0, 0);
    ctx.restore();
    return L;
  };

  /** Dust motes / bokeh, optionally weighted by a layer's alpha (e.g. inside shafts). */
  K.motes = (ctx, o) => {
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const { n = 500, seed = 5, color = "#dcecff", within = null, size = [0.5, 1.8], alpha = 0.7, boost = 3, bokeh = 0.04, em = null, region = null } = o;
    const r = K.rng(seed);
    let data = null;
    if (within) data = within.getContext("2d").getImageData(0, 0, W, H).data;
    let placed = 0;
    let tries = 0;
    while (placed < n && tries < n * 60) {
      tries++;
      const x = r() * W;
      const y = r() * H;
      if (region && !region(x / W, y / H)) continue;
      let w = 1;
      if (data) {
        const k = 4 * ((y | 0) * W + (x | 0));
        w = Math.min(1, (data[k + 3] / 255) * boost);
      }
      if (r() > w) continue;
      placed++;
      const big = r() < bokeh;
      const s = big ? K.lerp(6, 18, r()) * (W / 2400) : K.lerp(size[0], size[1], r() * r()) * (W / 2400);
      const a = big ? K.lerp(0.03, 0.09, r()) : alpha * K.lerp(0.25, 1, r()) * w;
      for (const c of em ? [ctx, em] : [ctx]) {
        const gr = c.createRadialGradient(x, y, 0, x, y, s * (big ? 1 : 2.2));
        gr.addColorStop(0, K.rgba(color, a));
        gr.addColorStop(big ? 0.8 : 0.35, K.rgba(color, a * (big ? 0.7 : 0.4)));
        gr.addColorStop(1, K.rgba(color, 0));
        c.save();
        c.globalCompositeOperation = "lighter";
        c.fillStyle = gr;
        c.fillRect(x - s * 2.5, y - s * 2.5, s * 5, s * 5);
        c.restore();
      }
    }
  };

  /** Final grade: soft S-curve, split-tone, vignette, navy black floor, fine triangular grain. */
  K.finish = (ctx, o = {}) => {
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const {
      grain = 3.2,
      vignette = 0.55,
      floor = K.P.bg,
      seed = 3,
      curve = 0.22,
      cx = 0.5,
      cy = 0.5,
      shadowTint = [0.0, 0.01, 0.03],
      highTint = [0.02, 0.0, -0.02],
      sat = 1.05,
      exposure = 1,
    } = o;
    const img = ctx.getImageData(0, 0, W, H);
    const d = img.data;
    const f = K.hex(floor).map((v) => v / 255);
    const r = K.rng(seed);
    const asp = W / H;
    for (let j = 0; j < H; j++) {
      const dy = (j / H - cy) * 1.0;
      for (let i = 0; i < W; i++) {
        const k = 4 * (j * W + i);
        const dx = ((i / W - cx) * asp) / 1.6;
        const dist = Math.sqrt(dx * dx + dy * dy) * 1.25;
        const vg = 1 - vignette * K.smooth(0.3, 1.05, dist);
        let R = (d[k] / 255) * exposure;
        let G = (d[k + 1] / 255) * exposure;
        let B = (d[k + 2] / 255) * exposure;
        // soft shoulder
        R = R / (1 + R * 0.08) * 1.08;
        G = G / (1 + G * 0.08) * 1.08;
        B = B / (1 + B * 0.08) * 1.08;
        R = Math.min(1, R);
        G = Math.min(1, G);
        B = Math.min(1, B);
        R += curve * (R * R * (3 - 2 * R) - R);
        G += curve * (G * G * (3 - 2 * G) - G);
        B += curve * (B * B * (3 - 2 * B) - B);
        const lum = 0.2126 * R + 0.7152 * G + 0.0722 * B;
        R = lum + (R - lum) * sat;
        G = lum + (G - lum) * sat;
        B = lum + (B - lum) * sat;
        const sh = 1 - lum;
        R += shadowTint[0] * sh * sh + highTint[0] * lum * lum;
        G += shadowTint[1] * sh * sh + highTint[1] * lum * lum;
        B += shadowTint[2] * sh * sh + highTint[2] * lum * lum;
        R *= vg;
        G *= vg;
        B *= vg;
        R = f[0] + R * (1 - f[0]);
        G = f[1] + G * (1 - f[1]);
        B = f[2] + B * (1 - f[2]);
        const n = (r() + r() - 1) * grain * (0.6 + lum);
        d[k] = R * 255 + n;
        d[k + 1] = G * 255 + n;
        d[k + 2] = B * 255 + n * 1.1;
      }
    }
    ctx.putImageData(img, 0, 0);
  };

  // ---------- drawing primitives ----------
  /** Glowing polyline (screen points) on one or more contexts. */
  K.glow = (ctxs, pts, o) => {
    const { color, width = 2, a = 1, core = "#ffffff", layers = [[7, 0.05], [3, 0.2], [1, 0.85]], coreMix = 0.55 } = o;
    if (pts.length < 2) return;
    for (const ctx of ctxs) {
      if (!ctx) continue;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const [m, al] of layers) {
        ctx.lineWidth = Math.max(0.5, width * m);
        ctx.strokeStyle = K.rgba(m <= 1 ? K.mix(color, core, coreMix) : color, al * a);
        K.poly(ctx, pts);
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  /** Glowing dot. */
  K.dot = (ctxs, x, y, r, color, a = 1, core = "#ffffff") => {
    for (const ctx of ctxs) {
      if (!ctx) continue;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, K.rgba(core, a));
      gr.addColorStop(0.18, K.rgba(K.mix(color, core, 0.4), a * 0.8));
      gr.addColorStop(0.45, K.rgba(color, a * 0.25));
      gr.addColorStop(1, K.rgba(color, 0));
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = gr;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.restore();
    }
  };

  /** Brushed-metal strut between projected points A,B. spec/rim per end in [0,1]. */
  K.strut = (ctx, A, B, o) => {
    const {
      r = 0.02,
      light = [-0.6, -0.8],
      base = "#1b212b",
      hi = K.P.ivory,
      rim = K.P.cyan,
      spec = [0.5, 0.5],
      rimA = [0.2, 0.2],
      diffuse = 0.4,
      fog = 0,
      fogColor = K.P.fog,
      em = null,
      minW = 0.7,
    } = o;
    const t = Math.max(minW, r * (A.s + B.s));
    const dx = B.x - A.x;
    const dy = B.y - A.y;
    const L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L;
    const ny = dx / L;
    const side = Math.sign(nx * light[0] + ny * light[1]) || 1;
    const fade = 1 - fog;
    ctx.save();
    ctx.lineCap = "round";
    const bc = K.mix(K.mix(base, "#4a5566", diffuse * 0.6), fogColor, fog);
    ctx.strokeStyle = K.rgba(bc, 1);
    ctx.lineWidth = t;
    K.line(ctx, A, B);
    if (t > 2.2) {
      // shadow side
      const so = -side * t * 0.28;
      ctx.strokeStyle = K.rgba("#000000", 0.4 * fade);
      ctx.lineWidth = t * 0.38;
      K.line(ctx, { x: A.x + nx * so, y: A.y + ny * so }, { x: B.x + nx * so, y: B.y + ny * so });
    }
    // specular streak (gradient along the strut)
    const off = side * t * 0.2;
    const a2 = { x: A.x + nx * off, y: A.y + ny * off };
    const b2 = { x: B.x + nx * off, y: B.y + ny * off };
    const gr = ctx.createLinearGradient(a2.x, a2.y, b2.x, b2.y);
    gr.addColorStop(0, K.rgba(hi, spec[0] * fade));
    gr.addColorStop(0.5, K.rgba(hi, (spec[0] + spec[1]) * 0.5 * fade * 0.85));
    gr.addColorStop(1, K.rgba(hi, spec[1] * fade));
    ctx.strokeStyle = gr;
    ctx.lineWidth = Math.max(0.5, t * 0.24);
    K.line(ctx, a2, b2);
    // coloured rim from the core light
    if (rimA[0] + rimA[1] > 0.02) {
      const ro = -side * t * 0.38;
      const a3 = { x: A.x + nx * ro, y: A.y + ny * ro };
      const b3 = { x: B.x + nx * ro, y: B.y + ny * ro };
      const g3 = ctx.createLinearGradient(a3.x, a3.y, b3.x, b3.y);
      g3.addColorStop(0, K.rgba(rim, rimA[0] * fade));
      g3.addColorStop(1, K.rgba(rim, rimA[1] * fade));
      ctx.strokeStyle = g3;
      ctx.lineWidth = Math.max(0.5, t * 0.16);
      K.line(ctx, a3, b3);
      if (em && rimA[0] + rimA[1] > 0.5) {
        em.save();
        em.lineCap = "round";
        em.strokeStyle = g3;
        em.lineWidth = Math.max(0.5, t * 0.16);
        K.line(em, a3, b3);
        em.restore();
      }
    }
    ctx.restore();
    if (em && Math.max(spec[0], spec[1]) > 0.75) {
      em.save();
      em.globalCompositeOperation = "lighter";
      em.strokeStyle = gr;
      em.lineWidth = Math.max(0.5, t * 0.2);
      K.line(em, a2, b2);
      em.restore();
    }
  };

  /** Cylinder highlight factor for an axis e lit from direction l seen from v. */
  K.cylSpec = (e, l, v, pw = 40) => {
    const h = V.norm(V.add(l, v));
    const c = V.dot(e, h);
    return Math.pow(Math.max(0, Math.sqrt(Math.max(0, 1 - c * c))), pw);
  };
  K.cylDiff = (e, l) => {
    const c = V.dot(e, l);
    return Math.sqrt(Math.max(0, 1 - c * c));
  };

  /** Draw an image (e.g. a blurred snapshot) clipped to a screen polygon. */
  K.frost = (ctx, pts, snap, o = {}) => {
    const { tint = K.P.cyan, tintA = 0.08, a = 0.92, edge = K.P.ivory, edgeA = 0.3, irid = 0.2 } = o;
    ctx.save();
    K.poly(ctx, pts);
    ctx.closePath();
    ctx.clip();
    if (snap) {
      ctx.globalAlpha = a;
      ctx.drawImage(snap, 0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.globalAlpha = 1;
    }
    let minx = Infinity;
    let miny = Infinity;
    let maxx = -Infinity;
    let maxy = -Infinity;
    for (const p of pts) {
      minx = Math.min(minx, p.x);
      miny = Math.min(miny, p.y);
      maxx = Math.max(maxx, p.x);
      maxy = Math.max(maxy, p.y);
    }
    const gr = ctx.createLinearGradient(minx, miny, maxx, maxy);
    gr.addColorStop(0, K.rgba(K.P.ivory, tintA * 1.2));
    gr.addColorStop(0.5, K.rgba(tint, tintA * 0.5));
    gr.addColorStop(1, K.rgba(tint, tintA));
    ctx.fillStyle = gr;
    ctx.fillRect(minx, miny, maxx - minx, maxy - miny);
    ctx.restore();
    // fresnel edge with thin-film tint
    ctx.save();
    ctx.lineJoin = "round";
    const eg = ctx.createLinearGradient(minx, miny, maxx, maxy);
    eg.addColorStop(0, K.rgba(edge, edgeA));
    eg.addColorStop(0.45, K.rgba(K.mix(K.P.cyan, edge, 0.5), edgeA * (1 - irid)));
    eg.addColorStop(0.7, K.rgba(K.P.violet, edgeA * irid * 2));
    eg.addColorStop(1, K.rgba(K.P.amber, edgeA * irid));
    ctx.strokeStyle = eg;
    ctx.lineWidth = 1.1 * (ctx.canvas.width / 2400);
    K.poly(ctx, pts);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  };

  /** Blurred snapshot of a canvas (for frosted glass). */
  K.snapshot = (src, blur = 6, scale = 0.5) => {
    const c = K.canvas(src.width * scale, src.height * scale);
    const x = c.getContext("2d");
    x.filter = `blur(${blur * scale}px)`;
    x.drawImage(src, 0, 0, c.width, c.height);
    return c;
  };

  /** Reflective floor grid (instrument hairlines) receding into fog. */
  K.floorGrid = (ctx, cam, o = {}) => {
    const { y = -3, ext = 14, step = 0.5, color = K.P.silver, a = 0.12, zFade = [4, 18], cx = 0, cz = 0 } = o;
    ctx.save();
    ctx.lineWidth = Math.max(0.6, cam.W / 2400);
    for (let k = -ext; k <= ext; k += step) {
      for (const dir of [0, 1]) {
        const p0 = dir ? [cx + k, y, cz - ext] : [cx - ext, y, cz + k];
        const p1 = dir ? [cx + k, y, cz + ext] : [cx + ext, y, cz + k];
        const N = 40;
        for (let s = 0; s < N; s++) {
          const q0 = V.lerp(p0, p1, s / N);
          const q1 = V.lerp(p0, p1, (s + 1) / N);
          const seg = cam.segment(q0, q1);
          if (!seg) continue;
          const z = (seg[0].z + seg[1].z) / 2;
          const fa = a * (1 - K.smooth(zFade[0], zFade[1], z)) * K.smooth(0.5, 2.5, z);
          if (fa < 0.004) continue;
          ctx.strokeStyle = K.rgba(color, fa);
          K.line(ctx, seg[0], seg[1]);
        }
      }
    }
    ctx.restore();
  };

  g.K = K;
})(window);
