/* Hidden-line ridge terrain with contour emphasis, and paths draped on it. Requires lib.js. */
(function () {
  "use strict";

  /**
   * field(x,z) -> height (world units). color(h,x,z) -> rgb array. Rows run along x, far to near.
   * Each row's ridge is filled underneath (partially opaque) so nearer rows occlude farther ones.
   */
  K.terrain = (ctx, cam, o) => {
    const {
      field,
      color,
      xr = [-6, 6],
      zr = [-6, 6],
      rows = 160,
      cols = 320,
      contour = 0,
      contourBoost = 0.7,
      lineW = 1,
      fill = "#05070d",
      fillA = 0.88,
      fogNear = 6,
      fogFar = 20,
      fogMax = 0.9,
      fogColor = K.P.fog,
      em = null,
      emAbove = 0.75,
      lineA = 0.9,
    } = o;
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const px = W / 2400;
    const farFirst = cam.depth([0, 0, zr[0]]) > cam.depth([0, 0, zr[1]]);
    ctx.save();
    ctx.lineCap = "round";
    for (let ri = 0; ri <= rows; ri++) {
      const t = farFirst ? ri / rows : 1 - ri / rows;
      const z = K.lerp(zr[0], zr[1], t);
      const pts = [];
      const hs = [];
      for (let c = 0; c <= cols; c++) {
        const x = K.lerp(xr[0], xr[1], c / cols);
        const h = field(x, z);
        const p = cam.project([x, h, z]);
        pts.push(p);
        hs.push(h);
      }
      const vis = pts.filter(Boolean);
      if (vis.length < 2) continue;
      const zAvg = vis[(vis.length / 2) | 0].z;
      const fog = fogMax * K.smooth(fogNear, fogFar, zAvg);
      const rowFade = K.smooth(0, 0.18, ri / rows); // far rows fade in: no hard back edge
      // occluding fill under the ridge
      ctx.beginPath();
      let started = false;
      for (const p of pts) {
        if (!p) continue;
        if (!started) {
          ctx.moveTo(p.x, p.y);
          started = true;
        } else ctx.lineTo(p.x, p.y);
      }
      ctx.lineTo(vis[vis.length - 1].x, H + 10);
      ctx.lineTo(vis[0].x, H + 10);
      ctx.closePath();
      const fc = K.mix(fill, fogColor, fog * 0.8);
      const fg = ctx.createLinearGradient(vis[0].x, 0, vis[vis.length - 1].x, 0);
      fg.addColorStop(0, K.rgba(fc, 0));
      fg.addColorStop(0.18, K.rgba(fc, fillA * rowFade));
      fg.addColorStop(0.82, K.rgba(fc, fillA * rowFade));
      fg.addColorStop(1, K.rgba(fc, 0));
      ctx.fillStyle = fg;
      ctx.fill();
      // ridge, per segment colour
      for (let c = 0; c < cols; c++) {
        const a = pts[c];
        const b = pts[c + 1];
        if (!a || !b) continue;
        const h = (hs[c] + hs[c + 1]) / 2;
        const x = K.lerp(xr[0], xr[1], (c + 0.5) / cols);
        let col = color(h, x, z);
        let boost = 0;
        if (contour) {
          const f = (h * contour) % 1;
          const d = Math.min(f, 1 - f);
          boost = K.smooth(0.12, 0.0, d) * contourBoost;
          col = K.mix(col, K.mix(col, "#ffffff", 0.45), boost);
        }
        const lum = (col[0] * 0.3 + col[1] * 0.55 + col[2] * 0.15) / 255;
        const u = c / cols;
        const edge = K.smooth(0, 0.16, u) * K.smooth(1, 0.84, u) * rowFade;
        ctx.strokeStyle = K.rgba(K.mix(col, fogColor, fog), lineA * (0.55 + 0.45 * boost) * (1 - fog * 0.6) * edge);
        ctx.lineWidth = Math.max(0.6 * px, lineW * px * (0.8 + boost) * Math.min(1.6, a.s / (H * 0.12)));
        K.line(ctx, a, b);
        if (em && lum > emAbove) {
          em.strokeStyle = K.rgba(col, (lum - emAbove) * 2 * (1 - fog));
          em.lineWidth = ctx.lineWidth;
          K.line(em, a, b);
        }
      }
    }
    ctx.restore();
  };

  /** Project a world polyline lying on the terrain (y from field + lift). */
  K.drape = (cam, field, pts2d, lift = 0.03) =>
    pts2d.map(([x, z]) => cam.project([x, field(x, z) + lift, z])).filter(Boolean);
})();
