"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { RotateCcw, Trash, Zap } from "lucide-react";
import { brush, createGridRouter, DENSE_THRESHOLD, parseVenue, type RouteResult } from "@/lib/lab/routing";
import { cn } from "@/lib/utils";
import { Bench, FrameCorners, type BenchSource } from "./bench";
import { ActionButton, Legend, RangeControl, Readouts, RunState, Segmented, SwitchControl, useSettled } from "./controls";
import { useBenchRuntime, useCanvasLayer, type DrawFn } from "./use-canvas-layer";

/* -------------------------------------------------------------------------- */
/*  Venue                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * A 14 × 9 plaza: gate on the west edge, exit on the east, four pillar blocks
 * that split it into a north lane, a wide central concourse and a south lane.
 */
const VENUE_MAP = [
  "..............",
  "...##....##...",
  "...##....##...",
  "..............",
  "G............E",
  "..............",
  "...##....##...",
  "...##....##...",
  "..............",
] as const;

const VENUE = parseVenue(VENUE_MAP);
const COLS = VENUE.cols;
const ROWS = VENUE.rows;
const CELL = 10; // SVG units per cell
const VB_W = COLS * CELL;
const VB_H = ROWS * CELL;

const DEFAULT_LAMBDA = 4;
const LAMBDA_MAX = 6;
/** Brush radius (cells) and density added per 0.4 cells of stroke. */
const BRUSH_RADIUS = 1.6;
const STROKE_STEP = 0.4;
const ADD_PER_STEP = 0.14;
const ERASE_PER_STEP = -0.32;

/**
 * The scenario the bench opens with: a surge in the central concourse, a pocket
 * in the south lane and a light crowd in the north lane. Tuned so sweeping λ
 * passes through four distinct plans: straight through (λ ≤ 1), skirting the
 * edge of the surge (1.5–2), and the long, clear north lane (λ ≥ 3).
 */
function defaultCrowd(): Float32Array {
  const d = new Float32Array(COLS * ROWS);
  brush(VENUE, d, 6.5, 4, 3, 0.7);
  brush(VENUE, d, 8.5, 5, 2, 0.45);
  brush(VENUE, d, 7.5, 8.3, 1.9, 0.75);
  brush(VENUE, d, 11.5, 0.6, 1.6, 0.3);
  return d;
}

const pct = (v: number) => `${Math.round(v * 100)}%`;
const centre = (i: number) => [((i % COLS) + 0.5) * CELL, (Math.floor(i / COLS) + 0.5) * CELL] as const;
const toPoints = (path: number[]) => path.map((i) => centre(i).join(",")).join(" ");
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/* -------------------------------------------------------------------------- */
/*  Route geometry for the canvas walkers (built once per route)                */
/* -------------------------------------------------------------------------- */

interface RouteGeom {
  xs: Float32Array;
  ys: Float32Array;
  cum: Float32Array;
  total: number;
}

function routeGeom(path: number[]): RouteGeom {
  const n = path.length;
  const xs = new Float32Array(n);
  const ys = new Float32Array(n);
  const cum = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    xs[i] = (path[i] % COLS) + 0.5;
    ys[i] = Math.floor(path[i] / COLS) + 0.5;
    cum[i] = i === 0 ? 0 : cum[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]);
  }
  return { xs, ys, cum, total: n > 1 ? cum[n - 1] : 0 };
}

/** Reused output for `sample` so the animation loop never allocates. */
const PT = { x: 0, y: 0 };

function sample(g: RouteGeom, s: number): typeof PT {
  const { xs, ys, cum } = g;
  let i = 1;
  while (i < cum.length - 1 && cum[i] < s) i++;
  const seg = cum[i] - cum[i - 1] || 1;
  const k = Math.min(1, Math.max(0, (s - cum[i - 1]) / seg));
  PT.x = xs[i - 1] + (xs[i] - xs[i - 1]) * k;
  PT.y = ys[i - 1] + (ys[i] - ys[i - 1]) * k;
  return PT;
}

const TAU = Math.PI * 2;
const DASH = [3, 3];
const SOLID: number[] = [];

/**
 * Walkers flowing along a route: `count` heads evenly spaced, each with a short
 * fading tail. `t` in seconds (0 for a static frame), `s` px per cell.
 */
function drawWalkers(
  ctx: CanvasRenderingContext2D,
  g: RouteGeom,
  t: number,
  s: number,
  count: number,
  speed: number,
  color: string,
  size: number,
  alpha: number,
) {
  if (g.total <= 0) return;
  ctx.fillStyle = color;
  for (let k = 0; k < count; k++) {
    const head = (t * speed + (k * g.total) / count) % g.total;
    for (let j = 0; j < 4; j++) {
      const at = head - j * 0.2;
      if (at < 0) break;
      const edge = Math.min(1, at / 0.5, (g.total - at) / 0.5);
      if (edge <= 0) continue;
      const pt = sample(g, at);
      ctx.globalAlpha = alpha * edge * (1 - j * 0.26);
      ctx.beginPath();
      ctx.arc(pt.x * s, pt.y * s, size * (1 - j * 0.18), 0, TAU);
      ctx.fill();
    }
  }
}

/* -------------------------------------------------------------------------- */
/*  Component                                                                   */
/* -------------------------------------------------------------------------- */

type Tool = "add" | "erase";

export function RoutingBench({ source, className }: { source: BenchSource; className?: string }) {
  const uid = useId();
  const hintId = `${uid}-hint`;
  // useId output may contain characters that are awkward inside url(#…); keep it plain.
  const hatchId = `lab-hatch-${uid.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const [router] = useState(() => createGridRouter(VENUE));
  const [density, setDensity] = useState(defaultCrowd);
  const [lambda, setLambda] = useState(DEFAULT_LAMBDA);
  const [tool, setTool] = useState<Tool>("add");
  const [paintMode, setPaintMode] = useState(false);
  const [cursor, setCursor] = useState({ c: 6, r: 4 });
  const [keyboard, setKeyboard] = useState(false);

  const { ref, live, reduce } = useBenchRuntime<HTMLDivElement>();

  /* Both plans re-run on every change: Dijkstra over 126 cells is microseconds. */
  const { safe, shortest } = useMemo(() => {
    const shortestRoute = router.solve(density, 0, VENUE.gate, VENUE.exit);
    const safeRoute = router.solve(density, lambda, VENUE.gate, VENUE.exit);
    return { safe: safeRoute, shortest: shortestRoute };
  }, [router, density, lambda]);

  const samePath = safe.path.length === shortest.path.length && safe.path.every((v, i) => v === shortest.path[i]);
  const safeGeom = useMemo(() => routeGeom(safe.path), [safe]);
  const shortGeom = useMemo(() => routeGeom(shortest.path), [shortest]);

  /* ---------------------------- canvas walkers ---------------------------- */

  const hover = useRef({ x: 0, y: 0, active: false });

  const draw: DrawFn = (ctx, w, _h, now, p) => {
    const s = w / COLS; // px per cell
    const t = live ? now / 1000 : 0;

    if (!samePath) drawWalkers(ctx, shortGeom, t, s, 3, 1.4, p.muted, 1.8, 0.7);
    drawWalkers(ctx, safeGeom, t, s, 7, 2.4, p.signal, 2.6, 0.95);

    // Brush footprint under a fine pointer.
    const hv = hover.current;
    if (hv.active) {
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = tool === "erase" ? p.muted : p.warning;
      ctx.lineWidth = 1;
      ctx.setLineDash(tool === "erase" ? DASH : SOLID);
      ctx.beginPath();
      ctx.arc(hv.x * s, hv.y * s, BRUSH_RADIUS * s, 0, TAU);
      ctx.stroke();
      ctx.setLineDash(SOLID);
    }
    ctx.globalAlpha = 1;
  };

  const { canvasRef, redraw } = useCanvasLayer(draw, live);

  // While not animating, repaint the walkers' resting positions when the route changes.
  useEffect(() => {
    if (!live) redraw();
  }, [live, redraw, safeGeom, shortGeom, tool]);

  /* -------------------------------- painting ------------------------------- */

  /**
   * Paints from (x0, y0) to (x1, y1) with dabs every STROKE_STEP cells, so the
   * density laid down depends on distance travelled, not on pointer event rate.
   * A press without movement (`dab`) lays one stronger dab.
   */
  const stroke = useCallback((x0: number, y0: number, x1: number, y1: number, erase: boolean, dab: boolean) => {
    const base = erase ? ERASE_PER_STEP : ADD_PER_STEP;
    const dist = Math.hypot(x1 - x0, y1 - y0);
    if (!dab && dist < 1e-3) return;
    const steps = dab ? 1 : Math.ceil(dist / STROKE_STEP);
    const amount = dab ? base * 1.6 : (base * dist) / (steps * STROKE_STEP);
    setDensity((prev) => {
      const next = prev.slice();
      let changed = false;
      for (let i = 1; i <= steps; i++) {
        const k = dab ? 1 : i / steps;
        changed = brush(VENUE, next, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, BRUSH_RADIUS, amount) || changed;
      }
      return changed ? next : prev;
    });
  }, []);

  const painting = useRef<{ id: number; x: number; y: number; erase: boolean } | null>(null);

  const toCell = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * COLS,
      y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * ROWS,
    };
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" && !paintMode) return; // let the page scroll
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* capture is best-effort */
    }
    const { x, y } = toCell(e);
    const erase = tool === "erase" || e.shiftKey || e.altKey;
    painting.current = { id: e.pointerId, x, y, erase };
    setKeyboard(false);
    stroke(x, y, x, y, erase, true);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const pos = toCell(e);
    if (e.pointerType !== "touch") {
      hover.current.x = pos.x;
      hover.current.y = pos.y;
      hover.current.active = true;
      if (!live) redraw();
    }
    const p = painting.current;
    if (!p || p.id !== e.pointerId) return;
    stroke(p.x, p.y, pos.x, pos.y, p.erase, false);
    p.x = pos.x;
    p.y = pos.y;
  };

  const endStroke = (e: PointerEvent<HTMLDivElement>) => {
    if (painting.current?.id === e.pointerId) painting.current = null;
  };

  const onPointerLeave = () => {
    hover.current.active = false;
    if (!live) redraw();
  };

  /* -------------------------------- keyboard ------------------------------- */

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const move = (dc: number, dr: number) =>
      setCursor((c) => ({ c: Math.min(COLS - 1, Math.max(0, c.c + dc)), r: Math.min(ROWS - 1, Math.max(0, c.r + dr)) }));
    const x = cursor.c + 0.5;
    const y = cursor.r + 0.5;
    switch (e.key) {
      case "ArrowLeft":
        move(-1, 0);
        break;
      case "ArrowRight":
        move(1, 0);
        break;
      case "ArrowUp":
        move(0, -1);
        break;
      case "ArrowDown":
        move(0, 1);
        break;
      case " ":
      case "Enter":
        setDensity((prev) => {
          const next = prev.slice();
          return brush(VENUE, next, x, y, 1.15, 0.34) ? next : prev;
        });
        break;
      case "Backspace":
      case "Delete":
        setDensity((prev) => {
          const next = prev.slice();
          return brush(VENUE, next, x, y, 1.15, -1.5) ? next : prev;
        });
        break;
      default:
        return;
    }
    e.preventDefault();
    setKeyboard(true);
  };

  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    let visible = false;
    try {
      visible = e.currentTarget.matches(":focus-visible");
    } catch {
      visible = false;
    }
    setKeyboard(visible);
  };

  /* ------------------------------- actions ------------------------------- */

  const surge = () => {
    // Drop a crowd somewhere open, away from the gate and exit.
    setDensity((prev) => {
      const next = prev.slice();
      for (let tries = 0; tries < 20; tries++) {
        const x = 2.5 + Math.random() * (COLS - 5);
        const y = 0.5 + Math.random() * (ROWS - 1);
        if (brush(VENUE, next, x, y, 1.6 + Math.random() * 1.2, 0.55 + Math.random() * 0.4)) break;
      }
      return next;
    });
  };

  /* ------------------------------- read-outs ------------------------------- */

  const lambdaText = lambda.toFixed(2);
  const describe = (r: RouteResult) => `${plural(r.steps, "step")}, crosses ${plural(r.denseCells, "dense cell")}`;
  const summary = !safe.reachable
    ? "No route from the gate to the exit."
    : `Risk-weighted route at λ ${lambdaText}: ${describe(safe)}. Shortest route: ${describe(shortest)}.` +
      (samePath ? " The two routes coincide." : "");
  const cursorText = keyboard
    ? `Cursor at column ${cursor.c + 1}, row ${cursor.r + 1}, crowd ${pct(density[cursor.r * COLS + cursor.c])}. `
    : "";
  const announced = useSettled(cursorText + summary, 450);

  const extra = shortest.distance > 0 ? safe.distance / shortest.distance - 1 : 0;
  const avoided = shortest.exposure > 0 ? 1 - safe.exposure / shortest.exposure : 0;

  const figureLabel =
    `Venue grid of ${COLS} by ${ROWS} cells with the gate on the west edge, the exit on the east edge and four pillar blocks. ` +
    "Amber cells show crowd density you can paint. The solid cyan line is the risk-weighted route; the dashed line is the plain shortest route. " +
    summary;

  return (
    <Bench
      id="exp-01"
      code="EXP-01"
      kicker="Graph search · Dijkstra"
      title="Risk-weighted routing"
      description={
        <>
          Paint a crowd into the venue and the route from gate to exit re-plans on every stroke. Each step costs its
          length × (1 + λ · risk), so risk bends the path instead of blocking it. The dashed line ignores risk; the
          solid line pays λ for it. Turn λ up and watch distance trade for safety.
        </>
      }
      source={source}
      footnote={`Runs in your browser. Simplified from ${source.title}'s implementation: one risk value per cell and a single λ, solved with a binary-heap Dijkstra.`}
      status={<RunState live={live} reduce={reduce} />}
      className={className}
    >
      <div className="relative">
        <FrameCorners />
        <div
          ref={ref}
          role="application"
          aria-label="Crowd painter"
          aria-describedby={hintId}
          tabIndex={0}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endStroke}
          onPointerCancel={endStroke}
          onPointerLeave={onPointerLeave}
          onKeyDown={onKeyDown}
          onFocus={onFocus}
          onBlur={() => setKeyboard(false)}
          className={cn(
            "relative aspect-[14/9] w-full cursor-crosshair select-none overflow-hidden bg-background/50",
            paintMode && "ring-1 ring-warning/50",
          )}
          style={{ touchAction: paintMode ? "none" : "pan-x pan-y pinch-zoom" }}
        >
          <svg
            role="img"
            aria-label={figureLabel}
            viewBox={`0 0 ${VB_W} ${VB_H}`}
            className="absolute inset-0 size-full"
            preserveAspectRatio="none"
          >
            <defs>
              <pattern id={hatchId} width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="2.4" className="stroke-foreground/25" strokeWidth="0.6" />
              </pattern>
            </defs>

            {/* Cell lattice */}
            <path
              d={
                Array.from({ length: COLS - 1 }, (_, i) => `M${(i + 1) * CELL} 0V${VB_H}`).join("") +
                Array.from({ length: ROWS - 1 }, (_, i) => `M0 ${(i + 1) * CELL}H${VB_W}`).join("")
              }
              className="stroke-foreground/[0.07]"
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
              fill="none"
            />

            {/* Crowd density */}
            <g>
              {Array.from(density, (v, i) => {
                if (VENUE.walls[i] || v < 0.02) return null;
                const x = (i % COLS) * CELL;
                const y = Math.floor(i / COLS) * CELL;
                return (
                  <rect
                    key={i}
                    x={x + 0.6}
                    y={y + 0.6}
                    width={CELL - 1.2}
                    height={CELL - 1.2}
                    rx={1.2}
                    className={cn("fill-warning", v >= DENSE_THRESHOLD && "stroke-warning")}
                    fillOpacity={0.1 + v * 0.62}
                    strokeWidth={v >= DENSE_THRESHOLD ? 1 : 0}
                    strokeOpacity={0.7}
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}
            </g>

            {/* Walls */}
            <g>
              {Array.from(VENUE.walls, (w, i) =>
                w ? (
                  <rect
                    key={i}
                    x={(i % COLS) * CELL}
                    y={Math.floor(i / COLS) * CELL}
                    width={CELL}
                    height={CELL}
                    fill={`url(#${hatchId})`}
                    className="stroke-foreground/20"
                    strokeWidth={1}
                    vectorEffect="non-scaling-stroke"
                  />
                ) : null,
              )}
            </g>

            {/* Routes */}
            {safe.reachable ? (
              <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                <polyline
                  points={toPoints(safe.path)}
                  className="stroke-signal"
                  strokeOpacity={0.16}
                  strokeWidth={9}
                  vectorEffect="non-scaling-stroke"
                />
                <polyline
                  points={toPoints(safe.path)}
                  className="stroke-signal"
                  strokeWidth={2.25}
                  vectorEffect="non-scaling-stroke"
                />
                <polyline
                  points={toPoints(shortest.path)}
                  className="stroke-foreground/70"
                  strokeWidth={1.25}
                  strokeDasharray="4 5"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            ) : null}

            {/* Gate and exit */}
            {[VENUE.gate, VENUE.exit].map((i) => (
              <rect
                key={i}
                x={(i % COLS) * CELL + 1.5}
                y={Math.floor(i / COLS) * CELL + 1.5}
                width={CELL - 3}
                height={CELL - 3}
                rx={1}
                className="fill-background stroke-signal"
                strokeWidth={1.5}
                vectorEffect="non-scaling-stroke"
              />
            ))}

            {/* Keyboard cursor */}
            {keyboard ? (
              <rect
                x={cursor.c * CELL + 0.8}
                y={cursor.r * CELL + 0.8}
                width={CELL - 1.6}
                height={CELL - 1.6}
                rx={1}
                fill="none"
                className="stroke-foreground"
                strokeWidth={1.5}
                strokeDasharray="3 2"
                vectorEffect="non-scaling-stroke"
              />
            ) : null}
          </svg>

          <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 size-full" />

          {/* Gate / exit annotations */}
          <span
            aria-hidden
            className="pointer-events-none absolute font-mono text-[0.58rem] uppercase tracking-[0.16em] text-signal sm:text-[0.62rem]"
            style={{ left: `${(0.12 / COLS) * 100}%`, top: `${(3.55 / ROWS) * 100}%` }}
          >
            Gate
          </span>
          <span
            aria-hidden
            className="pointer-events-none absolute -translate-x-full font-mono text-[0.58rem] uppercase tracking-[0.16em] text-signal sm:text-[0.62rem]"
            style={{ left: `${((COLS - 0.12) / COLS) * 100}%`, top: `${(3.55 / ROWS) * 100}%` }}
          >
            Exit
          </span>
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute bottom-2 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-full border border-hairline bg-background/80 px-3 py-1 font-mono text-[0.6rem] uppercase tracking-[0.14em] text-muted-foreground backdrop-blur-sm",
              !paintMode && "any-pointer-coarse:block",
            )}
          >
            Turn Paint on to draw
          </span>
        </div>
      </div>

      <p id={hintId} className="mt-3 font-mono text-[0.66rem] leading-relaxed text-muted-foreground">
        <span className="any-pointer-coarse:hidden">Drag to paint crowd · Shift-drag erases · </span>
        <span className="hidden any-pointer-coarse:inline">Switch Paint on, then drag to draw · </span>
        Keyboard: arrows move the cursor, Space adds crowd, Backspace clears.
      </p>
      <p className="sr-only" aria-live="polite">
        {announced}
      </p>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] items-end gap-x-8 gap-y-4 md:grid-cols-[minmax(0,1fr)_auto]">
        <RangeControl
          id={`${uid}-lambda`}
          label="Risk aversion λ"
          value={lambda}
          min={0}
          max={LAMBDA_MAX}
          step={0.25}
          onChange={setLambda}
          display={`λ = ${lambdaText}`}
          valueText={`lambda ${lambdaText}`}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label="Brush"
            value={tool}
            onChange={setTool}
            options={[
              { value: "add", label: "Add crowd" },
              { value: "erase", label: "Erase" },
            ]}
          />
          <SwitchControl
            label="Paint"
            checked={paintMode}
            onChange={setPaintMode}
            className="hidden any-pointer-coarse:inline-flex"
          />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <ActionButton onClick={surge}>
          <Zap aria-hidden />
          Random surge
        </ActionButton>
        <ActionButton onClick={() => setDensity(defaultCrowd())}>
          <RotateCcw aria-hidden />
          Reset scenario
        </ActionButton>
        <ActionButton onClick={() => setDensity(new Float32Array(COLS * ROWS))}>
          <Trash aria-hidden />
          Clear crowd
        </ActionButton>
      </div>

      <Readouts
        className="mt-6"
        items={[
          {
            label: "Risk-weighted",
            value: safe.reachable ? plural(safe.steps, "step") : "No route",
            note: `${plural(safe.denseCells, "dense cell")} · exposure ${safe.exposure.toFixed(1)}`,
            tone: "signal",
          },
          {
            label: "Shortest",
            value: shortest.reachable ? plural(shortest.steps, "step") : "No route",
            note: `${plural(shortest.denseCells, "dense cell")} · exposure ${shortest.exposure.toFixed(1)}`,
          },
          {
            label: "Trade-off",
            value: samePath ? "Same route" : `+${pct(extra)} length`,
            note: samePath ? "risk not worth a detour" : `−${pct(Math.max(0, avoided))} crowd exposure`,
          },
          {
            label: "Edge cost",
            value: `d × (1 + ${lambdaText}·r)`,
            note: "r = crowd density of the cell entered",
          },
        ]}
      />
      <Legend
        className="mt-4"
        items={[
          { swatch: <span className="h-0.5 w-5 rounded-full bg-signal" />, label: "risk-weighted route" },
          { swatch: <span className="w-5 border-t border-dashed border-foreground/70" />, label: "shortest route" },
          { swatch: <span className="size-2.5 rounded-[2px] bg-warning/60" />, label: "crowd density" },
          {
            swatch: (
              <span className="size-2.5 border border-foreground/30 bg-[repeating-linear-gradient(45deg,var(--hairline)_0_1px,transparent_1px_3px)]" />
            ),
            label: "pillar",
          },
        ]}
      />
    </Bench>
  );
}
