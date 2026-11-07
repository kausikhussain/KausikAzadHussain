"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { Dices, Repeat, Zap } from "lucide-react";
import { createNetwork, forward, maxAbsWeight, type Network } from "@/lib/lab/network";
import { cn } from "@/lib/utils";
import { Bench, FrameCorners, type BenchSource } from "./bench";
import { ActionButton, Legend, RangeControl, Readouts, RunState, useSettled } from "./controls";
import { useBenchRuntime, useCanvasLayer, type DrawFn } from "./use-canvas-layer";

/* -------------------------------------------------------------------------- */
/*  Geometry                                                                    */
/* -------------------------------------------------------------------------- */

const SIZES = [3, 5, 4, 2] as const;
const INITIAL_SEED = 7;
const INITIAL_INPUTS = [0.6, -0.3, 0.9];

/**
 * A compact viewBox keeps SVG text legible on a 360px phone (≈ 0.9 px per unit)
 * without becoming oversized in the desktop column (≈ 1.4 px per unit).
 */
const VB_W = 320;
const VB_H = 230;
const LAYER_X = [30, 108, 186, 258] as const;
const GAP = 40;
const R = [13, 10, 10, 13] as const;
/** Layer prefixes for neuron names: x (input), h, g (hidden), y (output). */
const PREFIX = ["x", "h", "g", "y"] as const;
const SUB = ["₀", "₁", "₂", "₃", "₄", "₅", "₆", "₇", "₈", "₉"];
const neuronName = (layer: number, i: number) => `${PREFIX[layer]}${SUB[i + 1] ?? i + 1}`;

/** Seconds for the signal to cross one layer: shared by CSS delays and canvas pulses. */
const HOP = 0.3;
const WAVE_SLOTS = 8;
const IDLE_WAVE_MS = 2800;

const nodeY = (layer: number, i: number) => 8 + VB_H / 2 + (i - (SIZES[layer] - 1) / 2) * GAP;

interface EdgeGeom {
  layer: number;
  from: number;
  to: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** Edge endpoints trimmed to the node rims (static, computed once). */
const EDGES: EdgeGeom[] = SIZES.slice(0, -1).flatMap((nIn, l) =>
  Array.from({ length: nIn * SIZES[l + 1] }, (_, k) => {
    const to = Math.floor(k / nIn);
    const from = k % nIn;
    const ax = LAYER_X[l];
    const ay = nodeY(l, from);
    const bx = LAYER_X[l + 1];
    const by = nodeY(l + 1, to);
    const len = Math.hypot(bx - ax, by - ay);
    const ux = (bx - ax) / len;
    const uy = (by - ay) / len;
    return {
      layer: l,
      from,
      to,
      x1: ax + ux * R[l],
      y1: ay + uy * R[l],
      x2: bx - ux * R[l + 1],
      y2: by - uy * R[l + 1],
    };
  }),
);

const fmt = (v: number) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(2);
const TAU = Math.PI * 2;
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/**
 * The single strongest chain from an input to an output, scoring each chain by
 * |input| × Π|weight| (dynamic programming over layers).
 */
function dominantPath(net: Network, input: ArrayLike<number>): number[] {
  const L = net.sizes.length;
  let score = Array.from(input, (v) => Math.abs(v));
  const back: number[][] = [];
  for (let l = 0; l < L - 1; l++) {
    const nIn = net.sizes[l];
    const next: number[] = [];
    const arg: number[] = [];
    for (let j = 0; j < net.sizes[l + 1]; j++) {
      let best = -1;
      let bi = 0;
      for (let i = 0; i < nIn; i++) {
        const s = score[i] * Math.abs(net.weights[l][j * nIn + i]);
        if (s > best) {
          best = s;
          bi = i;
        }
      }
      next.push(best);
      arg.push(bi);
    }
    back.push(arg);
    score = next;
  }
  let node = score.indexOf(Math.max(...score));
  const path = [node];
  for (let l = L - 2; l >= 0; l--) {
    node = back[l][node];
    path.unshift(node);
  }
  return path;
}

/* -------------------------------------------------------------------------- */
/*  Component                                                                   */
/* -------------------------------------------------------------------------- */

export function NetworkBench({ source, className }: { source: BenchSource; className?: string }) {
  const uid = useId();
  const [seed, setSeed] = useState(INITIAL_SEED);
  const [inputs, setInputs] = useState(INITIAL_INPUTS);
  const { ref, live, reduce } = useBenchRuntime<HTMLDivElement>();

  const net = useMemo(() => createNetwork(SIZES, seed), [seed]);
  const maxW = useMemo(() => maxAbsWeight(net), [net]);
  const acts = useMemo(() => forward(net, inputs), [net, inputs]);
  const chain = useMemo(() => dominantPath(net, inputs), [net, inputs]);
  const outputs = Array.from(acts[SIZES.length - 1]);

  /* ------------------------------ pulse waves ------------------------------ */

  // Ring buffer of wave start times (ms). Mutated only in handlers/effects.
  const waves = useRef<Float64Array>(new Float64Array(WAVE_SLOTS).fill(-1e9));
  const waveCursor = useRef(0);
  const lastWave = useRef(-1e9);

  const fire = useCallback((force = false) => {
    const now = performance.now();
    if (!force && now - lastWave.current < 180) return;
    lastWave.current = now;
    waves.current[waveCursor.current++ % WAVE_SLOTS] = now;
  }, []);

  // Idle: a pulse every few seconds while on screen.
  useEffect(() => {
    if (!live) return;
    fire(true);
    const id = window.setInterval(() => fire(true), IDLE_WAVE_MS);
    return () => window.clearInterval(id);
  }, [live, fire]);

  const draw: DrawFn = (ctx, w, _h, now, p) => {
    if (!live) return; // static frame: the SVG already shows every activation
    const s = w / VB_W;
    const L = SIZES.length;
    for (let k = 0; k < WAVE_SLOTS; k++) {
      const age = (now - waves.current[k]) / 1000;
      if (age < 0 || age > HOP * (L - 1) + 0.6) continue;

      // Pulses travelling along edges, sized by each edge's contribution w·a.
      for (let e = 0; e < EDGES.length; e++) {
        const edge = EDGES[e];
        const local = (age - edge.layer * HOP) / HOP;
        if (local < 0 || local > 1) continue;
        const c = net.weights[edge.layer][edge.to * SIZES[edge.layer] + edge.from] * acts[edge.layer][edge.from];
        const mag = Math.min(1, Math.abs(c) / 1.1);
        if (mag < 0.04) continue;
        const t = easeInOut(local);
        ctx.globalAlpha = mag * (local < 0.15 ? local / 0.15 : 1) * (1 - 0.35 * local);
        ctx.fillStyle = c >= 0 ? p.signal : p.warning;
        ctx.beginPath();
        ctx.arc(
          (edge.x1 + (edge.x2 - edge.x1) * t) * s,
          (edge.y1 + (edge.y2 - edge.y1) * t) * s,
          (1.1 + 2.1 * mag) * s,
          0,
          TAU,
        );
        ctx.fill();
      }

      // Arrival ripples on each layer as the wave reaches it.
      ctx.lineWidth = 1;
      for (let l = 1; l < L; l++) {
        const since = age - l * HOP;
        if (since < 0 || since > 0.55) continue;
        const a = acts[l];
        for (let j = 0; j < a.length; j++) {
          const v = l === L - 1 ? a[j] : Math.abs(a[j]);
          ctx.globalAlpha = (1 - since / 0.55) * (0.15 + 0.6 * v);
          ctx.strokeStyle = l === L - 1 || a[j] >= 0 ? p.signal : p.warning;
          ctx.beginPath();
          ctx.arc(LAYER_X[l] * s, nodeY(l, j) * s, (R[l] + since * 26) * s, 0, TAU);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
  };

  const { canvasRef, redraw } = useCanvasLayer(draw, live);
  useEffect(() => {
    if (!live) redraw();
  }, [live, redraw]);

  /* -------------------------------- actions -------------------------------- */

  const setInput = (i: number, v: number) => {
    setInputs((prev) => prev.map((x, k) => (k === i ? v : x)));
    fire();
  };
  const reseed = () => {
    setSeed((s) => s + 1);
    fire(true);
  };
  const invert = () => {
    setInputs((prev) => prev.map((x) => (x === 0 ? 0 : -x)));
    fire(true);
  };

  /* ------------------------------- rendering ------------------------------- */

  const delay = (layer: number) => (reduce ? 0 : Math.round(layer * HOP * 1000));
  const fade = (layer: number): CSSProperties => ({
    transition: `opacity 420ms cubic-bezier(0.16, 1, 0.3, 1) ${delay(layer)}ms`,
  });
  const onChain = (e: EdgeGeom) => chain[e.layer] === e.from && chain[e.layer + 1] === e.to;

  const chainText = chain.map((n, l) => neuronName(l, n)).join(" → ");
  const outText = outputs.map((v, j) => `${neuronName(3, j)} = ${v.toFixed(2)}`).join(", ");
  const inText = inputs.map((v, i) => `${neuronName(0, i)} = ${fmt(v)}`).join(", ");
  const summary = `Outputs ${outText}. Inputs ${inText}. Strongest pathway ${chainText}. Weight seed ${seed}.`;
  const announced = useSettled(summary, 500);

  const figureLabel =
    "Feed-forward network diagram: 3 inputs, hidden layers of 5 and 4 neurons, and 2 outputs. " +
    "Edge thickness shows weight size; cyan edges are positive weights and amber edges negative. " +
    "Node brightness shows activation: tanh in the hidden layers, sigmoid at the outputs. " +
    `Currently ${outText}.`;

  return (
    <Bench
      id="exp-02"
      code="EXP-02"
      kicker="Forward pass · tanh / sigmoid"
      title="Signal propagation"
      description={
        <>
          The lattice behind this site, made literal. Move the inputs and the signal flows layer by layer: every
          neuron sums its weighted inputs and squashes them through tanh, the outputs through a sigmoid. The weights
          are seeded random numbers, not a trained model, so re-seed to meet a different network. It is the same
          operation every prediction in a learned model runs.
        </>
      }
      source={source}
      footnote={`Runs in your browser. Seeded random weights, not a trained model. A forward pass simplified from the networks described in ${source.title}'s manuscript.`}
      status={<RunState live={live} reduce={reduce} />}
      className={className}
    >
      <div className="relative">
        <FrameCorners />
        <div ref={ref} className="relative aspect-[32/23] w-full overflow-hidden bg-background/50">
          <svg role="img" aria-label={figureLabel} viewBox={`0 0 ${VB_W} ${VB_H}`} className="absolute inset-0 size-full">
            {/* Layer captions */}
            <g aria-hidden className="fill-muted-foreground font-mono" fontSize={7.5} letterSpacing="0.12em">
              {["INPUT", "TANH", "TANH", "SIGMOID"].map((t, l) => (
                <text key={t + l} x={LAYER_X[l]} y={14} textAnchor="middle">
                  {t}
                </text>
              ))}
              <path
                d={`M${LAYER_X[0] - 14} 21H${LAYER_X[3] + 14}`}
                className="stroke-foreground/10"
                strokeWidth={1}
                strokeDasharray="1 3"
              />
            </g>

            {/* Dominant pathway underlay */}
            <g aria-hidden>
              {EDGES.filter(onChain).map((e) => (
                <line
                  key={`c-${e.layer}-${e.from}-${e.to}`}
                  x1={e.x1}
                  y1={e.y1}
                  x2={e.x2}
                  y2={e.y2}
                  className="stroke-foreground/15"
                  strokeWidth={9}
                  strokeLinecap="round"
                />
              ))}
            </g>

            {/* Weights */}
            <g aria-hidden>
              {EDGES.map((e) => {
                const wv = net.weights[e.layer][e.to * SIZES[e.layer] + e.from];
                const contrib = Math.abs(wv * acts[e.layer][e.from]);
                return (
                  <line
                    key={`${e.layer}-${e.from}-${e.to}`}
                    x1={e.x1}
                    y1={e.y1}
                    x2={e.x2}
                    y2={e.y2}
                    className={wv >= 0 ? "stroke-signal" : "stroke-warning"}
                    strokeWidth={0.4 + 2.6 * (Math.abs(wv) / maxW)}
                    strokeLinecap="round"
                    style={{ ...fade(e.layer), opacity: 0.14 + 0.72 * Math.min(1, contrib / 1.1) }}
                  />
                );
              })}
            </g>

            {/* Neurons */}
            <g aria-hidden>
              {SIZES.map((n, l) =>
                Array.from({ length: n }, (_, j) => {
                  const a = acts[l][j];
                  const x = LAYER_X[l];
                  const y = nodeY(l, j);
                  const r = R[l];
                  const isOut = l === SIZES.length - 1;
                  const pos = isOut ? a : Math.max(0, a);
                  const neg = isOut ? 0 : Math.max(0, -a);
                  return (
                    <g key={`${l}-${j}`}>
                      <circle cx={x} cy={y} r={r} className="fill-background stroke-foreground/30" strokeWidth={1} />
                      <circle cx={x} cy={y} r={r - 1.5} className="fill-signal" style={{ ...fade(l), opacity: 0.9 * pos }} />
                      <circle cx={x} cy={y} r={r - 1.5} className="fill-warning" style={{ ...fade(l), opacity: 0.9 * neg }} />
                      {l === 0 || isOut ? (
                        <text
                          x={x}
                          y={y + 3.4}
                          textAnchor="middle"
                          fontSize={9.5}
                          className={cn("font-mono", Math.abs(a) > 0.55 ? "fill-background" : "fill-foreground")}
                        >
                          {neuronName(l, j)}
                        </text>
                      ) : null}
                      {!isOut ? (
                        <text
                          x={x}
                          y={y + r + 9}
                          textAnchor="middle"
                          fontSize={8}
                          className={cn("font-mono", l === 0 ? "fill-foreground" : "fill-muted-foreground")}
                        >
                          {fmt(a)}
                        </text>
                      ) : null}
                      {isOut ? (
                        <g>
                          <text x={x + r + 6} y={y - 1.5} fontSize={10} className="fill-foreground font-mono">
                            {a.toFixed(2)}
                          </text>
                          <rect x={x + r + 6} y={y + 4} width={36} height={2} rx={1} className="fill-foreground/15" />
                          <rect
                            x={x + r + 6}
                            y={y + 4}
                            width={36}
                            height={2}
                            rx={1}
                            className="fill-signal"
                            style={{
                              transform: `scaleX(${a})`,
                              transformOrigin: "0 50%",
                              transformBox: "fill-box",
                              transition: `transform 420ms cubic-bezier(0.16, 1, 0.3, 1) ${delay(l)}ms`,
                            }}
                          />
                        </g>
                      ) : null}
                    </g>
                  );
                }),
              )}
            </g>
          </svg>
          <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {announced}
      </p>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-x-5 gap-y-2 sm:grid-cols-3">
        {inputs.map((v, i) => (
          <RangeControl
            key={i}
            id={`${uid}-x${i}`}
            label={`Input ${neuronName(0, i)}`}
            value={v}
            min={-1}
            max={1}
            step={0.01}
            onChange={(nv) => setInput(i, nv)}
            display={fmt(v)}
            valueText={v.toFixed(2)}
          />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <ActionButton onClick={reseed}>
          <Dices aria-hidden />
          Re-seed weights
        </ActionButton>
        <ActionButton onClick={invert}>
          <Repeat aria-hidden />
          Invert inputs
        </ActionButton>
        <ActionButton
          onClick={() => fire(true)}
          disabled={reduce}
          title={reduce ? "Pulses are off while reduced motion is on" : undefined}
        >
          <Zap aria-hidden />
          Fire pulse
        </ActionButton>
      </div>

      <Readouts
        className="mt-6"
        items={[
          ...outputs.map((v, j) => ({
            label: `Output ${neuronName(3, j)}`,
            value: v.toFixed(3),
            note: v >= 0.5 ? "above 0.5" : "below 0.5",
            tone: "signal" as const,
          })),
          { label: "Strongest pathway", value: chainText, note: "max |x| · Π|w| chain" },
          { label: "Weight seed", value: String(seed).padStart(4, "0"), note: "Glorot-uniform × 1.6" },
        ]}
      />
      <Legend
        className="mt-4"
        items={[
          { swatch: <span className="h-0.5 w-5 rounded-full bg-signal" />, label: "positive weight" },
          { swatch: <span className="h-0.5 w-5 rounded-full bg-warning" />, label: "negative weight" },
          { swatch: <span className="h-1 w-5 rounded-full bg-foreground/15" />, label: "strongest pathway" },
          { swatch: <span className="size-2.5 rounded-full bg-signal/70" />, label: "brightness = activation" },
        ]}
      />
    </Bench>
  );
}
