"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { EASE_OUT_EXPO } from "@/components/motion/reveal";
import { C, Hotspot, Label, NS, VisualFrame, mix, type VisualProps } from "./shared";
import { useSequence, useVisualRuntime } from "./use-visual";

/*
 * Victus: the coordinator–worker protocol, simulated in the browser.
 * Three PyTorch workers send gradients for a step_id; the coordinator closes
 * the step when all three arrive or the 5 s timeout fires, averages what it
 * received, applies SGD and broadcasts the new weights (lockstep, 500 steps).
 * A side lane shows the separate ZK reward path: Merkle root → Groth16 proof
 * (pre-generated, not created live) → TrainingReward.sol → equal share.
 */

type Pt = readonly [number, number];

const WORKER_Y = [28, 50, 72] as const;
const W = { x: 8, w: 28, h: 13 };
const COORD: Pt = [76, 50];
const COORD_R = 9;
const TOTAL_STEPS = 500;

const PHASES = ["gather", "average", "broadcast"] as const;

/** Cubic from a worker's port to the coordinator's west port. */
function ctrl(i: number): [Pt, Pt, Pt, Pt] {
  const y = WORKER_Y[i];
  return [
    [W.x + W.w, y],
    [52, y],
    [56, COORD[1]],
    [COORD[0] - COORD_R, COORD[1]],
  ];
}

function bezier([p0, p1, p2, p3]: [Pt, Pt, Pt, Pt], t: number): Pt {
  const u = 1 - t;
  const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
  const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
  return [+x.toFixed(2), +y.toFixed(2)];
}

/** Sampled keyframes along worker i's link, from t0 to t1 (reverse for broadcast). */
function track(i: number, t0: number, t1: number, n = 12) {
  const xs: number[] = [];
  const ys: number[] = [];
  for (let k = 0; k <= n; k++) {
    const [x, y] = bezier(ctrl(i), t0 + ((t1 - t0) * k) / n);
    xs.push(x);
    ys.push(y);
  }
  return { cx: xs, cy: ys };
}

const linkPath = (i: number) => {
  const [a, b, c, d] = ctrl(i);
  return `M${a[0]} ${a[1]} C ${b[0]} ${b[1]}, ${c[0]} ${c[1]}, ${d[0]} ${d[1]}`;
};

const LANE = [
  { title: "Poseidon Merkle root", sub: "depth 16 over the MNIST shard" },
  { title: "Groth16 inclusion proof", sub: "pre-generated, served by /api/proof" },
  { title: "TrainingReward.sol", sub: "verifyProof on local Hardhat" },
  { title: "Equal share paid", sub: "once per registered worker" },
] as const;
const LANE_X = 109;
const LANE_Y = [33, 46, 59, 72] as const;

const LABEL =
  "Illustrative simulation of the Victus training protocol, not a real run: three worker nodes send gradients for each step to a central coordinator, which waits for all three or a 5 second timeout, averages the gradients it received, applies SGD and broadcasts new weights back in lockstep. A side lane shows the reward path: a Poseidon Merkle root, a pre-generated Groth16 inclusion proof, the TrainingReward contract on a local Hardhat chain, and an equal share paid.";

const pad3 = (n: number) => String(n).padStart(3, "0");

export function DistributedNodes({ accent, className, interactive = true, tag }: VisualProps) {
  const rt = useVisualRuntime(interactive);
  const [offline, setOffline] = useState<readonly boolean[]>([false, false, false]);
  const [touched, setTouched] = useState(false);
  const [rejoin, setRejoin] = useState<{ worker: number; loop: number } | null>(null);
  const [live, setLive] = useState("");

  const anyOffline = offline.some(Boolean);
  // Until someone interacts, worker 3 is occasionally late so the timeout is visible.
  const autoStallLoop = (loop: number) => !touched && loop % 4 === 3;

  // A step that must wait for the timeout gathers for longer (time-compressed 5 s).
  const waitingFor = (loop: number) => anyOffline || autoStallLoop(loop);
  const seq = useSequence(
    { steps: PHASES.length, duration: (step, loop) => (step === 0 ? (waitingFor(loop) ? 2700 : 1500) : step === 1 ? 800 : 1200) },
    rt.playing,
  );

  const loop = rt.reduce ? 3 : seq.loop;
  const phase = rt.reduce ? "gather" : PHASES[seq.step];
  const waiting = waitingFor(loop);
  const stalled = autoStallLoop(loop) && !offline[2] ? 2 : -1;
  const anim = !rt.reduce;

  const received = [0, 1, 2].filter((i) => !offline[i] && i !== stalled);
  const stepNo = (loop % TOTAL_STEPS) + 1;
  const laneLit = rt.reduce ? 3 : loop % 5;

  const toggle = (i: number) => {
    const next = offline.map((v, k) => (k === i ? !v : v));
    setOffline(next);
    setTouched(true);
    const left = next.filter((v) => !v).length;
    if (next[i]) {
      setLive(
        `Worker ${i + 1} disconnected. Each step now closes on the 5 second timeout and averages the ${left} gradient${left === 1 ? "" : "s"} received.`,
      );
    } else {
      setRejoin({ worker: i, loop: seq.loop });
      setLive(`Worker ${i + 1} reconnected with the same id and was sent its shard and the latest weights.`);
    }
  };

  const phaseText =
    phase === "gather"
      ? waiting
        ? received.length === 0
          ? "Waiting · no gradients yet"
          : `Gathering · ${received.length} of 3 · timeout armed`
        : "Gathering gradients · 3 of 3"
      : phase === "average"
        ? received.length === 0
          ? "Step skipped · nothing to average"
          : `Average of ${received.length} → SGD`
        : "Broadcasting weights";

  const svg = (
    <>
      {/* Links */}
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={linkPath(i)}
          strokeWidth={1}
          strokeDasharray={offline[i] ? "2 4" : undefined}
          style={{ stroke: offline[i] ? mix(C.fg, 14) : mix(C.fg, 22), transition: "stroke 500ms ease" }}
          {...NS}
        />
      ))}

      {/* Workers */}
      {WORKER_Y.map((y, i) => {
        const off = offline[i];
        const late = i === stalled;
        return (
          <g key={i} style={{ opacity: off ? 0.45 : 1, transition: "opacity 500ms ease" }}>
            <rect
              x={W.x}
              y={y - W.h / 2}
              width={W.w}
              height={W.h}
              rx={2}
              strokeWidth={1}
              strokeDasharray={off ? "3 3" : undefined}
              style={{ fill: mix(C.surface2, 80), stroke: late ? C.warning : off ? mix(C.fg, 25) : mix(C.fg, 30) }}
              {...NS}
            />
            {/* CPU "bars" ticking while computing. */}
            {[0, 1, 2, 3].map((k) => (
              <rect
                key={k}
                x={W.x + W.w - 8.5 + k * 1.9}
                y={y + 1.2}
                width={1.2}
                height={3.2}
                rx={0.3}
                style={{ fill: off ? mix(C.fg, 20) : mix(C.accent, 65) }}
              >
                {anim && !off ? (
                  <animate
                    attributeName="opacity"
                    values="0.25;1;0.25"
                    dur="1.2s"
                    begin={`${(k * 0.15 + i * 0.2).toFixed(2)}s`}
                    repeatCount="indefinite"
                  />
                ) : null}
              </rect>
            ))}
            <circle cx={W.x + W.w} cy={y} r={0.9} style={{ fill: off ? mix(C.fg, 30) : C.accent }} />
          </g>
        );
      })}

      {/* Coordinator */}
      <circle cx={COORD[0]} cy={COORD[1]} r={COORD_R + 5} strokeWidth={1} style={{ stroke: C.line }} {...NS} />
      <motion.circle
        cx={COORD[0]}
        cy={COORD[1]}
        r={COORD_R}
        strokeWidth={1.5}
        style={{ fill: mix(C.surface2, 92), stroke: C.accent, filter: `drop-shadow(0 0 2px ${mix(C.accent, 55)})` }}
        animate={phase === "average" && anim ? { scale: [1, 1.08, 1] } : { scale: 1 }}
        transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
        {...NS}
      />
      {/* 5 s timeout ring: depletes while the step waits. */}
      {phase === "gather" && waiting ? (
        <motion.circle
          key={`timeout-${loop}`}
          cx={COORD[0]}
          cy={COORD[1]}
          r={COORD_R + 3}
          strokeWidth={0.55}
          strokeLinecap="round"
          transform={`rotate(-90 ${COORD[0]} ${COORD[1]})`}
          style={{ stroke: C.warning }}
          initial={anim ? { pathLength: 1 } : false}
          animate={{ pathLength: anim ? 0 : 0.4 }}
          transition={{ duration: anim ? 2.6 : 0, ease: "linear" }}
        />
      ) : null}

      {/* Packets */}
      {phase === "gather"
        ? [0, 1, 2]
            .filter((i) => !offline[i])
            .map((i) => {
              const late = i === stalled;
              const t1 = late ? 0.45 : 1;
              if (!anim) {
                const [x, y] = bezier(ctrl(i), late ? 0.3 : 0.62);
                return <circle key={i} cx={x} cy={y} r={1.1} style={{ fill: late ? C.warning : C.accent }} />;
              }
              return (
                <motion.circle
                  key={`g-${loop}-${i}`}
                  r={1.1}
                  style={{ fill: late ? C.warning : C.accent }}
                  initial={{ opacity: 0 }}
                  animate={{ ...track(i, 0, t1), opacity: late ? [0, 1, 1, 0] : [0, 1, 1, 1] }}
                  transition={{ duration: late ? 2.4 : 1.05, delay: i * 0.14, ease: "easeInOut" }}
                />
              );
            })
        : null}
      {phase === "broadcast" && received.length > 0
        ? [0, 1, 2]
            .filter((i) => !offline[i])
            .map((i) =>
              anim ? (
                <motion.circle
                  key={`b-${loop}-${i}`}
                  r={1}
                  style={{ fill: C.fg }}
                  initial={{ opacity: 0 }}
                  animate={{ ...track(i, 1, 0), opacity: [0, 1, 1, 0.2] }}
                  transition={{ duration: 0.95, delay: i * 0.05, ease: "easeInOut" }}
                />
              ) : null,
            )
        : null}

      {/* Dashboard relay to the reward lane */}
      <path d={`M${COORD[0] + COORD_R + 5} 50 L104 50`} strokeWidth={1} strokeDasharray="2 4" style={{ stroke: mix(C.fg, 20) }} {...NS} />

      {/* Reward lane */}
      <rect x={102} y={19} width={54} height={63} rx={2} strokeWidth={1} style={{ fill: mix(C.bg, 55), stroke: C.line }} {...NS} />
      <line x1={LANE_X} x2={LANE_X} y1={LANE_Y[0]} y2={LANE_Y[3]} strokeWidth={1} style={{ stroke: mix(C.fg, 18) }} {...NS} />
      {LANE_Y.map((y, k) => (
        <circle
          key={k}
          cx={LANE_X}
          cy={y}
          r={1.5}
          strokeWidth={1}
          style={{
            fill: k <= laneLit ? C.accent : C.bg,
            stroke: k <= laneLit ? C.accent : mix(C.fg, 35),
            transition: "fill 600ms ease, stroke 600ms ease",
          }}
          {...NS}
        />
      ))}
    </>
  );

  const overlay = (
    <>
      {WORKER_Y.map((y, i) => (
        <Label key={`w${i}`} x={W.x + 2.2} y={y - 2.2} size="sm" color={offline[i] ? C.muted : C.fg}>
          Worker {i + 1}
        </Label>
      ))}
      {WORKER_Y.map((y, i) => {
        const showRejoin = rejoin && rejoin.worker === i && !offline[i] && seq.loop - rejoin.loop <= 1;
        const text = offline[i]
          ? "Disconnected"
          : i === stalled
            ? "Late this step"
            : showRejoin
              ? "Rejoined · same id"
              : `Shard ${i + 1}/3 · CPU`;
        const col = offline[i] ? C.muted : i === stalled ? C.warning : showRejoin ? C.success : C.muted;
        return (
          <Label key={`s${i}`} x={W.x + 2.2} y={y + 2.9} size="xs" color={col}>
            {text}
          </Label>
        );
      })}

      <Label x={COORD[0]} y={COORD[1]} anchor="middle" size="md" color={C.fg}>
        Σ/n
      </Label>
      <Label x={COORD[0]} y={30} anchor="middle" baseline="bottom" size="md" color={C.fg} className="tabular-nums">
        Step {pad3(stepNo)} / {TOTAL_STEPS}
      </Label>
      <Label x={COORD[0]} y={31.4} anchor="middle" baseline="top" size="xs" minor>
        Simulated protocol
      </Label>
      <Label x={COORD[0]} y={64.5} anchor="middle" size="sm" color={C.fg}>
        Coordinator
      </Label>
      <Label x={COORD[0]} y={68.3} anchor="middle" size="xs" minor>
        Socket.IO · lockstep
      </Label>
      <Label
        x={COORD[0]}
        y={74.5}
        anchor="middle"
        size="xs"
        color={phase === "gather" && waiting ? C.warning : C.accent}
      >
        {phaseText}
      </Label>
      {phase === "gather" && waiting ? (
        <Label x={COORD[0] + COORD_R + 4} y={COORD[1] - COORD_R - 2} size="xs" color={C.warning} minor>
          5 s timeout
        </Label>
      ) : null}
      <Label x={45} y={83} anchor="middle" size="xs" minor>
        Gradients in · weights out
      </Label>

      <Label x={105} y={24.5} size="xs" color={C.fg}>
        Reward lane
      </Label>
      <Label x={154} y={24.5} anchor="end" size="xs" minor>
        Local chain
      </Label>
      {LANE.map((l, k) => (
        <Label key={l.title} x={LANE_X + 3.6} y={LANE_Y[k] - 1.4} size="xs" color={k <= laneLit ? C.fg : C.muted}>
          {l.title}
        </Label>
      ))}
      {LANE.map((l, k) => (
        <Label key={l.sub} x={LANE_X + 3.6} y={LANE_Y[k] + 2} size="xs" mono={false} minor>
          {l.sub}
        </Label>
      ))}

      {rt.interactive ? (
        <>
          {WORKER_Y.map((y, i) => (
            <Hotspot
              key={i}
              x={W.x - 1}
              y={y - W.h / 2 - 1}
              w={W.w + 2}
              h={W.h + 2}
              label={`${offline[i] ? "Reconnect" : "Disconnect"} worker ${i + 1}`}
              pressed={offline[i]}
              onClick={() => toggle(i)}
              className="group/worker"
            >
              <span
                aria-hidden
                className="absolute right-[0.4em] top-[0.35em] font-mono uppercase tracking-[0.12em] opacity-0 transition-opacity group-hover/worker:opacity-100 group-focus-visible/worker:opacity-100"
                style={{ fontSize: "max(6px, calc(4.6px + 0.4 * var(--su)))", color: C.accent }}
              >
                {offline[i] ? "Reconnect" : "Disconnect"}
              </span>
            </Hotspot>
          ))}
          <Label x={22} y={14.5} anchor="middle" size="xs" minor>
            Select a worker to drop it
          </Label>
        </>
      ) : null}
    </>
  );

  return (
    <VisualFrame
      rootRef={rt.rootRef}
      svgRef={rt.svgRef}
      interactive={rt.interactive}
      label={rt.interactive ? `${LABEL} Use the worker buttons to disconnect or reconnect a worker.` : LABEL}
      accent={accent}
      className={className}
      tag={tag}
      chips={["Protocol simulation"]}
      svg={svg}
      overlay={overlay}
      live={live}
    />
  );
}
