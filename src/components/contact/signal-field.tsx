"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Contact finale backdrop: signal lines arrive from every edge of the chamber and converge
 * on one luminous node (the Monolith's "single node" motif). On fine pointers the node
 * drifts toward the cursor, so the whole field bends with you.
 *
 * Canvas2D only (the site's one WebGL canvas lives behind this). Decorative and aria-hidden.
 * Pauses when offscreen or the tab is hidden; with reduced motion it paints one still frame.
 */

interface Line {
  /** Start on the chamber perimeter, in 0–1 units. */
  sx: number;
  sy: number;
  /** Perpendicular bend of the curve, as a fraction of its length. */
  bend: number;
  /** Pulse phase (0–1) and speed (per second). */
  phase: number;
  speed: number;
  weight: number;
}

function readColor(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

/** "#4cc9ff" → "76 201 255"; anything else falls back to the given triplet. */
function rgbTriplet(color: string, fallback: string): string {
  const hex = color.replace("#", "");
  if (/^[0-9a-f]{6}$/i.test(hex)) {
    return `${parseInt(hex.slice(0, 2), 16)} ${parseInt(hex.slice(2, 4), 16)} ${parseInt(hex.slice(4, 6), 16)}`;
  }
  return fallback;
}

/** Deterministic pseudo-random so the composition is stable between visits. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function buildLines(count: number): Line[] {
  const rand = seeded(1027);
  const lines: Line[] = [];
  for (let i = 0; i < count; i++) {
    // Walk the perimeter (top → right → bottom → left) with a little jitter.
    const t = (i + rand() * 0.6) / count;
    const p = t * 4;
    const side = Math.floor(p);
    const f = p - side;
    const [sx, sy] =
      side === 0 ? [f, -0.04] : side === 1 ? [1.04, f] : side === 2 ? [1 - f, 1.04] : [-0.04, 1 - f];
    lines.push({
      sx,
      sy,
      bend: (rand() - 0.5) * 0.55,
      phase: rand(),
      speed: 0.06 + rand() * 0.09,
      weight: 0.5 + rand() * 0.9,
    });
  }
  return lines;
}

export function SignalField({
  className,
  /** Resting position of the node, in 0–1 units of the canvas. */
  anchor = { x: 0.74, y: 0.34 },
}: {
  className?: string;
  anchor?: { x: number; y: number };
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !host || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");

    let width = 0;
    let height = 0;
    let lines: Line[] = [];
    let signal = "76 201 255";
    let cobalt = "47 86 255";
    let ink = "236 232 223";
    let isLight = false;

    // Node position (eased) and its target, in CSS pixels.
    const node = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };
    let pointerInside = false;

    const readPalette = () => {
      isLight = !document.documentElement.classList.contains("dark");
      signal = rgbTriplet(readColor("--signal", "#4cc9ff"), signal);
      cobalt = rgbTriplet(readColor("--cobalt", "#2f56ff"), cobalt);
      ink = rgbTriplet(readColor("--foreground", "#ece8df"), ink);
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lines = buildLines(width < 640 ? 22 : width < 1100 ? 32 : 44);
      const restX = (width < 768 ? 0.78 : anchor.x) * width;
      const restY = (width < 768 ? 0.16 : anchor.y) * height;
      if (!pointerInside) {
        target.x = restX;
        target.y = restY;
      }
      if (node.x === 0 && node.y === 0) {
        node.x = restX;
        node.y = restY;
      }
    };

    const restPoint = () => ({
      x: (width < 768 ? 0.78 : anchor.x) * width,
      y: (width < 768 ? 0.16 : anchor.y) * height,
    });

    /** Point on the quadratic curve from a line's start to the node. */
    const curve = (line: Line, t: number) => {
      const x0 = line.sx * width;
      const y0 = line.sy * height;
      const dx = node.x - x0;
      const dy = node.y - y0;
      const cx = x0 + dx * 0.5 - dy * line.bend;
      const cy = y0 + dy * 0.5 + dx * line.bend;
      const u = 1 - t;
      return {
        x: u * u * x0 + 2 * u * t * cx + t * t * node.x,
        y: u * u * y0 + 2 * u * t * cy + t * t * node.y,
        x0,
        y0,
        cx,
        cy,
      };
    };

    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      const lineAlpha = isLight ? 0.16 : 0.11;

      // Signal lines, brightening as they approach the node.
      for (const line of lines) {
        const { x0, y0, cx, cy } = curve(line, 0);
        const grad = ctx.createLinearGradient(x0, y0, node.x, node.y);
        grad.addColorStop(0, `rgb(${ink} / 0)`);
        grad.addColorStop(0.55, `rgb(${cobalt} / ${lineAlpha})`);
        grad.addColorStop(1, `rgb(${signal} / ${lineAlpha * 3.2})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = line.weight * 0.9;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(cx, cy, node.x, node.y);
        ctx.stroke();
      }

      // Packets travelling inward.
      for (const line of lines) {
        const t = (line.phase + time * line.speed) % 1;
        const eased = t * t;
        const head = curve(line, eased);
        const tail = curve(line, Math.max(0, eased - 0.06));
        const a = Math.sin(Math.PI * t) * (isLight ? 0.7 : 0.9);
        ctx.strokeStyle = `rgb(${signal} / ${a * 0.55})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        ctx.lineTo(head.x, head.y);
        ctx.stroke();
        ctx.fillStyle = `rgb(${signal} / ${a})`;
        ctx.beginPath();
        ctx.arc(head.x, head.y, 1.6 * line.weight, 0, Math.PI * 2);
        ctx.fill();
      }

      // The luminous node: halo, breathing rings and a hot core.
      const breathe = 0.5 + 0.5 * Math.sin(time * 1.4);
      const haloR = Math.min(width, height) * 0.22;
      const halo = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, haloR);
      halo.addColorStop(0, `rgb(${signal} / ${isLight ? 0.22 : 0.3})`);
      halo.addColorStop(0.35, `rgb(${cobalt} / ${isLight ? 0.08 : 0.12})`);
      halo.addColorStop(1, `rgb(${cobalt} / 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(node.x, node.y, haloR, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 3; i++) {
        const r = 18 + i * 22 + breathe * 6;
        ctx.strokeStyle = `rgb(${signal} / ${(0.28 - i * 0.08) * (isLight ? 0.8 : 1)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      const core = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, 14);
      core.addColorStop(0, isLight ? `rgb(${signal} / 1)` : "rgb(255 255 255 / 1)");
      core.addColorStop(0.35, `rgb(${signal} / 0.95)`);
      core.addColorStop(1, `rgb(${signal} / 0)`);
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(node.x, node.y, 14, 0, Math.PI * 2);
      ctx.fill();
    };

    let raf = 0;
    let running = false;
    let visible = false;
    let last = performance.now();
    let clock = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock += dt;
      // Idle drift when the pointer is away; eased pursuit when it is inside.
      if (!pointerInside) {
        const rest = restPoint();
        target.x = rest.x + Math.sin(clock * 0.35) * width * 0.015;
        target.y = rest.y + Math.cos(clock * 0.28) * height * 0.02;
      }
      const k = 1 - Math.pow(0.0015, dt);
      node.x += (target.x - node.x) * k;
      node.y += (target.y - node.y) * k;
      draw(clock);
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running || reduce.matches || !visible || document.hidden) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const paintStill = () => {
      const rest = restPoint();
      node.x = rest.x;
      node.y = rest.y;
      draw(0.4);
    };
    const sync = () => {
      if (reduce.matches) {
        stop();
        paintStill();
      } else if (visible && !document.hidden) start();
      else stop();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !fine.matches || reduce.matches) return;
      const rect = host.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      pointerInside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
      if (pointerInside) {
        // Follow the cursor, but keep a little gravity toward the resting anchor.
        const rest = restPoint();
        target.x = x * 0.7 + rest.x * 0.3;
        target.y = y * 0.7 + rest.y * 0.3;
      }
    };
    const onPointerLeave = () => {
      pointerInside = false;
    };

    readPalette();
    resize();
    sync();
    if (reduce.matches) paintStill();

    const ro = new ResizeObserver(() => {
      resize();
      if (!running) paintStill();
    });
    ro.observe(host);
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry?.isIntersecting ?? false;
        sync();
      },
      { rootMargin: "120px 0px" },
    );
    io.observe(host);
    const mo = new MutationObserver(() => {
      readPalette();
      if (!running) paintStill();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    host.addEventListener("pointermove", onPointerMove, { passive: true });
    host.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", sync);
    reduce.addEventListener("change", sync);

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", sync);
      reduce.removeEventListener("change", sync);
    };
  }, [anchor.x, anchor.y]);

  return <canvas ref={canvasRef} aria-hidden="true" className={cn("pointer-events-none absolute inset-0", className)} />;
}
