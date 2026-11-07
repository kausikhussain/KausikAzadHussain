"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion } from "motion/react";
import { profile } from "@/content";
import { EASE_OUT_EXPO } from "@/components/motion/reveal";
import {
  announceIntroDone,
  getIntroPhase,
  markIntroSeen,
  setIntroPhase,
  shouldPlayIntro,
  subscribeIntro,
} from "./intro-state";

/* -------------------------------------------------------------------------------------------------
 * Timeline (seconds). Noise → nodes → hairlines → a signal pulse runs the chain, lighting each
 * node → the wordmark resolves behind it → the overlay wipes upward. Total ≤ 1.6 s.
 * -----------------------------------------------------------------------------------------------*/

const T = {
  noise: 0,
  nodes: 0.06,
  nodeStagger: 0.045,
  edges: 0.14,
  edgeStagger: 0.05,
  pulse: 0.42,
  pulseDuration: 0.5,
  word: 0.5,
  wordDuration: 0.55,
  exit: 1.02,
  exitDuration: 0.52,
  skipDuration: 0.38,
} as const;

const EASE_IN_OUT_QUINT = [0.83, 0, 0.17, 1] as const;

/* -------------------------------------------------------------------------------------------------
 * Geometry (SVG user units, viewBox 0 0 480 250). A triangle strip: the chain zig-zags between
 * two rails, and the rails close the triangles. It echoes the hero's lattice.
 * -----------------------------------------------------------------------------------------------*/

const NODES: readonly [number, number][] = [
  [36, 98],
  [116, 40],
  [200, 86],
  [282, 28],
  [364, 74],
  [444, 34],
];

const RAILS: readonly [number, number][] = [
  [0, 2],
  [2, 4],
  [1, 3],
  [3, 5],
];

/** Faint points that flicker before the structure forms. Fixed, so renders are deterministic. */
const NOISE: readonly [number, number][] = [
  [72, 22],
  [158, 112],
  [244, 58],
  [322, 118],
  [402, 18],
  [18, 40],
  [462, 104],
];

const CHAIN_D = NODES.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x} ${y}`).join(" ");

/** Fraction of the chain's length at which each node sits (0 … 1). */
const NODE_FRACTIONS: number[] = (() => {
  const cumulative = [0];
  for (let i = 1; i < NODES.length; i++) {
    const [ax, ay] = NODES[i - 1];
    const [bx, by] = NODES[i];
    cumulative.push(cumulative[i - 1] + Math.hypot(bx - ax, by - ay));
  }
  const total = cumulative[cumulative.length - 1];
  return cumulative.map((length) => length / total);
})();

/** The pulse is a dash of this share of the chain, travelling linearly from before the start to past the end. */
const PULSE_LENGTH = 0.1;

/** When the pulse's leading edge reaches a node (linear travel from offset -PULSE_LENGTH to 1). */
function pulseArrival(fraction: number) {
  return T.pulse + (fraction / (1 + PULSE_LENGTH)) * T.pulseDuration;
}

/* -------------------------------------------------------------------------------------------------
 * Loader
 * -----------------------------------------------------------------------------------------------*/

/** Client snapshot: play, and keep the overlay mounted until its exit has finished. */
const getShowSnapshot = () => shouldPlayIntro() && getIntroPhase() !== "done";
const getServerShowSnapshot = () => false;

/**
 * First-visit "signal → system" intro.
 *
 * - Renders nothing on the server and during hydration (`useSyncExternalStore` server snapshot),
 *   so the page underneath is fully in the HTML and hydration always matches.
 * - Plays only on the first home-page load per browser session, never under reduced motion,
 *   never for deep links (`/#contact`) or tabs opened in the background.
 * - Skippable by click/tap, any key, wheel/touch scroll or the visible "Skip intro" button.
 *   No focus trap and no scroll lock.
 * - Dispatches `window` `CustomEvent("intro:done")` as the overlay starts to leave (or right after
 *   hydration when it does not play). Use `useIntroGate()` from `./intro-state` to wait for it.
 */
export function IntroLoader() {
  const show = useSyncExternalStore(subscribeIntro, getShowSnapshot, getServerShowSnapshot);

  useEffect(() => {
    if (shouldPlayIntro()) return;
    setIntroPhase("done");
    announceIntroDone({ played: false, skipped: false });
  }, []);

  return show ? <IntroOverlay /> : null;
}

function IntroOverlay() {
  const [exit, setExit] = useState<{ skipped: boolean } | null>(null);
  const leaving = useRef(false);
  const doneTimer = useRef<number | undefined>(undefined);

  const leave = useCallback((skipped: boolean) => {
    if (leaving.current) return;
    leaving.current = true;
    setExit({ skipped });
    setIntroPhase("revealing");
    announceIntroDone({ played: true, skipped });
    const duration = skipped ? T.skipDuration : T.exitDuration;
    doneTimer.current = window.setTimeout(() => setIntroPhase("done"), duration * 1000);
  }, []);

  useEffect(() => {
    markIntroSeen();
    if (!leaving.current) setIntroPhase("playing");

    const auto = window.setTimeout(() => leave(false), T.exit * 1000);
    const skip = () => leave(true);
    window.addEventListener("keydown", skip);
    window.addEventListener("wheel", skip, { passive: true });
    window.addEventListener("touchmove", skip, { passive: true });

    return () => {
      window.clearTimeout(auto);
      window.removeEventListener("keydown", skip);
      window.removeEventListener("wheel", skip);
      window.removeEventListener("touchmove", skip);
    };
  }, [leave]);

  // If the overlay is torn down mid-exit (e.g. the layout unmounts), still settle the phase.
  useEffect(
    () => () => {
      if (doneTimer.current !== undefined) {
        window.clearTimeout(doneTimer.current);
        setIntroPhase("done");
      }
    },
    [],
  );

  const exitDuration = exit?.skipped ? T.skipDuration : T.exitDuration;

  return (
    <motion.div
      data-intro-overlay=""
      className="fixed inset-0 z-[90] flex flex-col bg-background text-foreground"
      style={{ pointerEvents: exit ? "none" : "auto" }}
      initial={false}
      animate={{ clipPath: exit ? "inset(0% 0% 100% 0%)" : "inset(0% 0% 0% 0%)" }}
      transition={{ duration: exitDuration, ease: EASE_IN_OUT_QUINT }}
      onPointerDown={() => leave(true)}
    >
      {/* Faint measurement plane, centred on the figure. */}
      <div
        aria-hidden
        className="hairline-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_38%_34%_at_50%_48%,black,transparent_75%)]"
      />

      <motion.div
        aria-hidden
        className="relative flex flex-1 items-center justify-center px-4"
        initial={false}
        animate={exit ? { opacity: 0, y: -28 } : { opacity: 1, y: 0 }}
        transition={{ duration: exitDuration * 0.8, ease: EASE_IN_OUT_QUINT }}
      >
        <IntroFigure />
      </motion.div>

      {/* Footer bar: progress hairline, label and the skip control. */}
      <div className="container-x relative pb-5 sm:pb-7">
        <div aria-hidden className="h-px w-full overflow-hidden bg-hairline">
          <motion.div
            className="h-full origin-left bg-signal"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: T.exit, ease: [0.65, 0, 0.35, 1] }}
          />
        </div>
        <div className="mt-3 flex items-center justify-between gap-4">
          <p aria-hidden className="label-mono text-[0.62rem]">
            Signal <span className="text-signal">→</span> System
          </p>
          <button
            type="button"
            onClick={() => leave(true)}
            className="label-mono inline-flex min-h-10 items-center rounded-full border border-hairline px-4 text-[0.62rem] transition-colors hover:border-foreground/30 hover:text-foreground"
          >
            Skip intro
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Figure: nodes, hairlines, pulse and wordmark in one SVG (SVG text is not an LCP candidate,
 * so the intro never competes with the real hero for Largest Contentful Paint).
 * -----------------------------------------------------------------------------------------------*/

function IntroFigure() {
  return (
    <svg
      viewBox="0 0 480 250"
      className="h-auto w-[min(86vw,560px)] overflow-visible"
      fill="none"
      focusable="false"
    >
      {/* Noise: points that flicker and settle low, before the structure exists. */}
      {NOISE.map(([cx, cy], i) => (
        <motion.circle
          key={`noise-${i}`}
          cx={cx}
          cy={cy}
          r={1.4}
          className="fill-foreground"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.55, 0.14] }}
          transition={{ duration: 0.7, times: [0, 0.35, 1], delay: T.noise + i * 0.035, ease: "easeOut" }}
        />
      ))}

      {/* Rails (fainter) then the chain (the path the signal will take). */}
      {RAILS.map(([a, b], i) => (
        <motion.path
          key={`rail-${a}-${b}`}
          d={`M${NODES[a][0]} ${NODES[a][1]} L${NODES[b][0]} ${NODES[b][1]}`}
          className="stroke-foreground"
          strokeOpacity={0.14}
          strokeWidth={1.2}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.45, ease: EASE_OUT_EXPO, delay: T.edges + 0.12 + i * T.edgeStagger }}
        />
      ))}
      {NODES.slice(1).map(([x, y], i) => (
        <motion.path
          key={`edge-${i}`}
          d={`M${NODES[i][0]} ${NODES[i][1]} L${x} ${y}`}
          className="stroke-foreground"
          strokeOpacity={0.32}
          strokeWidth={1.2}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.4, ease: EASE_OUT_EXPO, delay: T.edges + i * T.edgeStagger }}
        />
      ))}

      {/* Signal pulse: a short dash (with a soft halo) that runs the chain once. */}
      {[
        { width: 7, opacity: 0.22 },
        { width: 2, opacity: 1 },
      ].map(({ width, opacity }) => (
        <motion.path
          key={`pulse-${width}`}
          d={CHAIN_D}
          className="stroke-signal"
          strokeOpacity={opacity}
          strokeWidth={width}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: PULSE_LENGTH, pathOffset: -PULSE_LENGTH }}
          animate={{ pathOffset: 1 }}
          transition={{ duration: T.pulseDuration, ease: "linear", delay: T.pulse }}
        />
      ))}

      {/* Nodes: appear, then switch to signal (with a ring) as the pulse reaches them. */}
      {NODES.map(([cx, cy], i) => {
        const arrival = pulseArrival(NODE_FRACTIONS[i]);
        return (
          <g key={`node-${i}`}>
            <motion.circle
              cx={cx}
              cy={cy}
              r={3.2}
              className="fill-foreground [transform-box:fill-box] origin-center"
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 0.75, scale: 1 }}
              transition={{ duration: 0.4, ease: EASE_OUT_EXPO, delay: T.nodes + i * T.nodeStagger }}
            />
            <motion.circle
              cx={cx}
              cy={cy}
              r={3.6}
              className="fill-signal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.18, ease: "easeOut", delay: arrival }}
            />
            <motion.circle
              cx={cx}
              cy={cy}
              r={3.6}
              className="stroke-signal [transform-box:fill-box] origin-center"
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
              initial={{ opacity: 0, scale: 1 }}
              animate={{ opacity: [0, 0.9, 0], scale: [1, 1.6, 3.4] }}
              transition={{ duration: 0.55, times: [0, 0.15, 1], ease: "easeOut", delay: arrival }}
            />
          </g>
        );
      })}

      {/* Wordmark: resolves left → right just behind the pulse. */}
      <motion.text
        x={240}
        y={218}
        textAnchor="middle"
        className="display fill-foreground"
        style={{ fontSize: 112, letterSpacing: "-0.02em" }}
        initial={{ opacity: 0, clipPath: "inset(-20% 100% -20% 0%)" }}
        animate={{ opacity: 1, clipPath: "inset(-20% 0% -20% 0%)" }}
        transition={{
          clipPath: { duration: T.wordDuration, ease: EASE_OUT_EXPO, delay: T.word },
          opacity: { duration: 0.3, ease: "easeOut", delay: T.word },
        }}
      >
        {profile.shortName}
      </motion.text>
    </svg>
  );
}
