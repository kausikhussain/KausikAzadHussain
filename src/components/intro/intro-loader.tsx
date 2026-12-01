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
 * Timeline (seconds). Filaments ignite and run in toward the core → the Monolith's silhouette
 * rises column by column → the core flashes and the wordmark resolves → the overlay wipes upward.
 * Total ≤ 1.6 s.
 * -----------------------------------------------------------------------------------------------*/

const T = {
  filaments: 0,
  filamentStagger: 0.05,
  filamentDuration: 0.42,
  pulse: 0.22,
  pulseDuration: 0.42,
  columns: 0.3,
  columnStagger: 0.028,
  levels: 0.5,
  core: 0.72,
  word: 0.6,
  wordDuration: 0.5,
  exit: 1.02,
  exitDuration: 0.52,
  skipDuration: 0.38,
} as const;

const EASE_IN_OUT_QUINT = [0.83, 0, 0.17, 1] as const;

/* -------------------------------------------------------------------------------------------------
 * Geometry (SVG user units, viewBox 0 0 480 330): the same cathedral profile as the 3D Monolith,
 * drawn as columns and levels, with filaments converging on its core.
 * -----------------------------------------------------------------------------------------------*/

const CX = 240;
const BASE_Y = 236;
const HEIGHT = 196;
const HALF_W = 74;
const CORE: [number, number] = [CX, BASE_Y - HEIGHT * 0.46];

const sstep = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
/** Cathedral profile: pedestal waist, broad body, tapering spire (matches monolith-geometry). */
const radiusAt = (v: number) => Math.max(0.18, 0.5 + 0.5 * sstep(0.04, 0.3, v) - 0.72 * sstep(0.62, 1, v));

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Columns: for each of nine positions, the span of heights inside the profile. */
const COLUMNS = Array.from({ length: 9 }, (_, i) => {
  const u = Math.abs((i - 4) / 4);
  let top = 0;
  for (let s = 0; s <= 60; s++) if (radiusAt(s / 60) >= u - 1e-6) top = s / 60;
  const x = r1(CX + (i - 4) * (HALF_W / 4));
  return { x, y1: BASE_Y, y2: r1(BASE_Y - top * HEIGHT), outer: i === 0 || i === 8 };
}).filter((c) => c.y2 < c.y1 - 4);

/** Levels: horizontal beams across the profile. */
const LEVELS = Array.from({ length: 12 }, (_, j) => {
  const v = j / 11;
  const half = radiusAt(v) * HALF_W;
  const y = r1(BASE_Y - v * HEIGHT);
  return { d: `M${r1(CX - half)} ${y}H${r1(CX + half)}`, j };
});

/** A few glass cells that light up as the core ignites. */
const CELLS: readonly [number, number][] = [
  [-2, 3],
  [1, 4],
  [-1, 6],
  [2, 7],
  [0, 8],
  [-3, 5],
];
const CELL_W = HALF_W / 4;
const CELL_H = HEIGHT / 11;

/** Filaments: curves from the frame edges into the core. */
const FILAMENTS = [
  `M-20 70 C 80 40, 150 120, ${CORE[0]} ${CORE[1]}`,
  `M-10 250 C 90 280, 170 170, ${CORE[0]} ${CORE[1]}`,
  `M500 40 C 400 80, 320 60, ${CORE[0]} ${CORE[1]}`,
  `M500 220 C 420 190, 330 200, ${CORE[0]} ${CORE[1]}`,
  `M240 -20 C 210 30, 260 70, ${CORE[0]} ${CORE[1]}`,
];

/* -------------------------------------------------------------------------------------------------
 * Loader
 * -----------------------------------------------------------------------------------------------*/

/** Client snapshot: play, and keep the overlay mounted until its exit has finished. */
const getShowSnapshot = () => shouldPlayIntro() && getIntroPhase() !== "done";
const getServerShowSnapshot = () => false;

/**
 * First-visit "Monolith" intro.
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
      {/* Observatory air: a cobalt glow behind the figure and a faint measurement plane. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [background:radial-gradient(40%_38%_at_50%_44%,color-mix(in_oklab,var(--cobalt)_22%,transparent),transparent_70%)]"
      />
      <div
        aria-hidden
        className="hairline-grid pointer-events-none absolute inset-0 opacity-35 [mask-image:radial-gradient(ellipse_36%_34%_at_50%_46%,black,transparent_75%)]"
      />

      {/* Top instrument row. */}
      <div aria-hidden className="container-wide relative flex items-center justify-between pt-5 sm:pt-7">
        <p className="label-mono text-[0.6rem]">Fig. 00 — Ignition</p>
        <p className="label-mono text-[0.6rem]">Monolith / Realtime</p>
      </div>

      <motion.div
        aria-hidden
        className="relative flex flex-1 items-center justify-center px-4"
        initial={false}
        animate={exit ? { opacity: 0, y: -36, scale: 1.04 } : { opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: exitDuration * 0.8, ease: EASE_IN_OUT_QUINT }}
      >
        <IntroFigure />
      </motion.div>

      {/* Footer bar: progress hairline, label and the skip control. */}
      <div className="container-wide relative pb-5 sm:pb-7">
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
 * Figure: filaments, silhouette, core and wordmark in one SVG (SVG text is not an LCP candidate,
 * so the intro never competes with the real hero for Largest Contentful Paint).
 * -----------------------------------------------------------------------------------------------*/

function IntroFigure() {
  return (
    <svg viewBox="0 0 480 330" className="h-auto w-[min(88vw,600px)] overflow-visible" fill="none" focusable="false">
      <defs>
        <radialGradient id="intro-core">
          <stop offset="0" style={{ stopColor: "var(--foreground)", stopOpacity: 1 }} />
          <stop offset="0.18" style={{ stopColor: "var(--signal)", stopOpacity: 0.8 }} />
          <stop offset="1" style={{ stopColor: "var(--signal)", stopOpacity: 0 }} />
        </radialGradient>
      </defs>

      {/* 1 — Filaments ignite: faint fibres draw in, then a bright pulse runs each into the core. */}
      {FILAMENTS.map((d, i) => (
        <g key={`filament-${i}`}>
          <motion.path
            d={d}
            className="stroke-signal"
            strokeOpacity={0.28}
            strokeWidth={1}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: T.filamentDuration, ease: EASE_OUT_EXPO, delay: T.filaments + i * T.filamentStagger }}
          />
          <motion.path
            d={d}
            className="stroke-signal"
            strokeWidth={2.2}
            strokeLinecap="round"
            initial={{ pathLength: 0.16, pathOffset: -0.16, opacity: 1 }}
            animate={{ pathOffset: 1, opacity: [1, 1, 0] }}
            transition={{ duration: T.pulseDuration, ease: "easeIn", delay: T.pulse + i * T.filamentStagger, opacity: { times: [0, 0.85, 1], duration: T.pulseDuration, delay: T.pulse + i * T.filamentStagger } }}
          />
        </g>
      ))}

      {/* 2 — The silhouette rises: columns grow from the plinth, levels cross them. */}
      <motion.path
        d={`M${CX - HALF_W - 26} ${BASE_Y + 6}H${CX + HALF_W + 26}`}
        className="stroke-foreground"
        strokeOpacity={0.5}
        strokeWidth={1.2}
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.4, ease: EASE_OUT_EXPO, delay: T.columns - 0.08 }}
      />
      {COLUMNS.map((c, i) => (
        <motion.path
          key={`col-${i}`}
          d={`M${c.x} ${c.y1}V${c.y2}`}
          className="stroke-foreground"
          strokeOpacity={c.outer ? 0.85 : 0.5}
          strokeWidth={c.outer ? 1.6 : 1}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.45, ease: EASE_OUT_EXPO, delay: T.columns + Math.abs(i - (COLUMNS.length - 1) / 2) * T.columnStagger }}
        />
      ))}
      <motion.path
        d={`M${CX} ${COLUMNS[Math.floor(COLUMNS.length / 2)]?.y2 ?? BASE_Y - HEIGHT}V${BASE_Y - HEIGHT - 34}`}
        className="stroke-foreground"
        strokeOpacity={0.7}
        strokeWidth={1}
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.3, ease: EASE_OUT_EXPO, delay: T.columns + 0.22 }}
      />
      {LEVELS.map(({ d, j }) => (
        <motion.path
          key={`lvl-${j}`}
          d={d}
          className="stroke-foreground"
          strokeOpacity={0.22}
          strokeWidth={0.8}
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.35, ease: EASE_OUT_EXPO, delay: T.levels + j * 0.012 }}
        />
      ))}

      {/* 3 — Glass cells catch the light. */}
      {CELLS.map(([i, j], n) => (
        <motion.rect
          key={`cell-${n}`}
          x={CX + i * CELL_W + 1.5}
          y={BASE_Y - (j + 1) * CELL_H + 1.5}
          width={CELL_W - 3}
          height={CELL_H - 3}
          className="fill-signal stroke-signal"
          fillOpacity={0.14}
          strokeOpacity={0.6}
          strokeWidth={0.6}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0.7] }}
          transition={{ duration: 0.4, times: [0, 0.4, 1], ease: "easeOut", delay: T.core - 0.1 + n * 0.03 }}
        />
      ))}

      {/* 4 — The core ignites. */}
      <motion.circle
        cx={CORE[0]}
        cy={CORE[1]}
        r={26}
        fill="url(#intro-core)"
        className="[transform-box:fill-box] origin-center"
        initial={{ opacity: 0, scale: 0.2 }}
        animate={{ opacity: [0, 1, 0.85], scale: [0.2, 1.4, 1] }}
        transition={{ duration: 0.5, times: [0, 0.35, 1], ease: "easeOut", delay: T.core }}
      />

      {/* 5 — Wordmark resolves left → right. */}
      <motion.text
        x={CX}
        y={310}
        textAnchor="middle"
        className="display-grotesk fill-foreground"
        style={{ fontSize: 46, letterSpacing: "0.04em" }}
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
