"use client";

import { useCallback, useEffect, useRef } from "react";
import { useInView } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { useLabPalette, type LabPalette } from "./use-lab-palette";

/**
 * Draw callback for a canvas layer. Coordinates are CSS pixels (the DPR
 * transform is already applied); `now` is a rAF / performance.now() timestamp.
 * Must not allocate: it runs every frame while the layer animates.
 */
export type DrawFn = (ctx: CanvasRenderingContext2D, width: number, height: number, now: number, palette: LabPalette) => void;

interface LayerState {
  ctx: CanvasRenderingContext2D | null;
  w: number;
  h: number;
  dpr: number;
}

/**
 * A devicePixelRatio-aware 2D canvas layer:
 *  - sized with a ResizeObserver (backing store = CSS size × DPR, capped at 2×);
 *  - colours from the theme tokens, redrawn when the theme changes;
 *  - a requestAnimationFrame loop that runs only while `animate` is true,
 *    otherwise a single frame on demand via `redraw()`.
 */
export function useCanvasLayer(draw: DrawFn, animate: boolean) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  const palette = useLabPalette();
  const paletteRef = useRef(palette);
  const layer = useRef<LayerState>({ ctx: null, w: 0, h: 0, dpr: 1 });

  // Keep the latest draw closure and palette for the loop (runs before the effects below).
  useEffect(() => {
    drawRef.current = draw;
    paletteRef.current = palette;
  });

  const render = useCallback((now: number) => {
    const s = layer.current;
    const p = paletteRef.current;
    if (!s.ctx || !p || s.w === 0 || s.h === 0) return;
    s.ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    s.ctx.clearRect(0, 0, s.w, s.h);
    drawRef.current(s.ctx, s.w, s.h, now, p);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === "undefined") return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      ctx = null;
    }
    if (!ctx) return;
    const state = layer.current;
    state.ctx = ctx;
    const resize = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const bw = Math.max(1, Math.round(w * dpr));
      const bh = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== bw) canvas.width = bw;
      if (canvas.height !== bh) canvas.height = bh;
      state.w = w;
      state.h = h;
      state.dpr = dpr;
      render(performance.now());
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    return () => {
      ro.disconnect();
      state.ctx = null;
    };
  }, [render]);

  useEffect(() => {
    if (!animate) {
      render(performance.now());
      return;
    }
    let id = 0;
    const loop = (t: number) => {
      render(t);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [animate, render]);

  // Theme change: repaint with the new tokens.
  useEffect(() => {
    render(performance.now());
  }, [palette, render]);

  /** Paint one frame now (use after state changes while not animating). */
  const redraw = useCallback(() => render(performance.now()), [render]);

  return { canvasRef, redraw };
}

/**
 * Visibility + motion preference for a bench. `live` (on screen and motion
 * allowed) gates every idle animation. Server render: reduce = false, inView = false.
 */
export function useBenchRuntime<T extends Element = HTMLDivElement>() {
  const ref = useRef<T>(null);
  const inView = useInView(ref, { amount: 0.2 });
  const reduce = useReducedMotion();
  return { ref, inView, reduce, live: inView && !reduce };
}
