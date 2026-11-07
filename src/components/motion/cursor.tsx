"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Custom cursor for fine pointers: a small dot that tracks exactly, plus a ring that
 * eases behind it and morphs on interactive targets.
 *
 * Targets opt in with `data-cursor`:
 *  - `data-cursor="link"`  → ring grows (default for a, button, [role=button])
 *  - `data-cursor="view"`  → ring becomes a labelled disc (uses `data-cursor-label`, e.g. "View")
 *  - `data-cursor="drag"`  → "Drag" disc (Lab canvases, horizontal showcase)
 *  - `data-cursor="hide"`  → hides the ring (text inputs, canvases with their own crosshair)
 *
 * Never replaces the system cursor for keyboard/touch users, and is off under reduced motion.
 * The native cursor stays visible (we only add an ornament), so nothing is ever "lost".
 */
export function Cursor() {
  const root = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [label, setLabel] = useState<string | null>(null);
  const [mode, setMode] = useState<"idle" | "link" | "view" | "drag" | "hide">("idle");

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setEnabled(fine.matches && !reduce.matches);
    update();
    fine.addEventListener("change", update);
    reduce.addEventListener("change", update);
    return () => {
      fine.removeEventListener("change", update);
      reduce.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let x = -100;
    let y = -100;
    let rx = x;
    let ry = y;
    let raf = 0;
    let visible = false;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      if (!visible) {
        visible = true;
        rx = x;
        ry = y;
        // Visibility lives on the container so React never resets it on re-render.
        root.current?.style.setProperty("opacity", "1");
      }
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(
        "[data-cursor], a, button, [role='button'], input, textarea, select, label",
      );
      const explicit = target?.dataset.cursor as typeof mode | undefined;
      const tag = target?.tagName;
      const next =
        explicit ?? (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" ? "hide" : target ? "link" : "idle");
      setMode((m) => (m === next ? m : next));
      const nextLabel = target?.dataset.cursorLabel ?? (next === "drag" ? "Drag" : next === "view" ? "View" : null);
      setLabel((l) => (l === nextLabel ? l : nextLabel));
    };
    const onLeave = () => {
      visible = false;
      root.current?.style.setProperty("opacity", "0");
    };
    const loop = () => {
      rx += (x - rx) * 0.18;
      ry += (y - ry) * 0.18;
      if (dot.current) dot.current.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      if (ring.current) ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  const size = mode === "view" || mode === "drag" ? 76 : mode === "link" ? 44 : 28;
  return (
    <div
      ref={root}
      aria-hidden
      className="no-print pointer-events-none fixed inset-0 z-[95] opacity-0 transition-opacity duration-300"
    >
      <div
        ref={ring}
        className="absolute left-0 top-0 grid place-items-center rounded-full border transition-[width,height,background-color,border-color,opacity] duration-300 ease-out-expo"
        style={{
          width: size,
          height: size,
          opacity: mode === "hide" ? 0 : 1,
          borderColor: mode === "idle" ? "color-mix(in oklab, var(--foreground) 35%, transparent)" : "var(--signal)",
          backgroundColor:
            mode === "view" || mode === "drag" ? "color-mix(in oklab, var(--signal) 88%, transparent)" : "transparent",
        }}
      >
        {label ? (
          <span className="font-mono text-[0.62rem] uppercase tracking-[0.16em] text-signal-ink">{label}</span>
        ) : null}
      </div>
      <div
        ref={dot}
        className="absolute left-0 top-0 size-1.5 rounded-full bg-signal"
        style={{ opacity: mode === "view" || mode === "drag" || mode === "hide" ? 0 : 1 }}
      />
    </div>
  );
}
