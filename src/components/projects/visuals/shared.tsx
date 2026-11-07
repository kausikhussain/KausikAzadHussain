"use client";

import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { VisualRuntime } from "./use-visual";

/* -------------------------------------------------------------------------- */
/*  Public props shared by all nine visuals                                    */
/* -------------------------------------------------------------------------- */

export interface VisualProps {
  /** Project accent colour (hex from content). */
  accent: string;
  className?: string;
  /**
   * Default true. Pass false wherever the visual sits inside a link or button
   * (e.g. a project card): no buttons, no tooltips, autoplay only.
   */
  interactive?: boolean;
  /** Show the "Illustrative" corner tag (default true). */
  tag?: boolean;
}

/* -------------------------------------------------------------------------- */
/*  Design tokens (CSS variables only; light/dark handled by the theme)        */
/* -------------------------------------------------------------------------- */

export const C = {
  fg: "var(--foreground)",
  muted: "var(--muted-foreground)",
  soft: "var(--ink-soft)",
  line: "var(--hairline)",
  bg: "var(--background)",
  surface: "var(--surface)",
  surface2: "var(--surface-2)",
  /** Project accent; on the light theme it is deepened toward ink for contrast. */
  accent: "var(--pv-accent)",
  signal: "var(--signal)",
  signal2: "var(--signal-2)",
  success: "var(--success)",
  warning: "var(--warning)",
  planned: "var(--planned)",
  danger: "var(--destructive)",
} as const;

/** `color` at `pct`% strength over transparent. */
export const mix = (color: string, pct: number) => `color-mix(in oklab, ${color} ${pct}%, transparent)`;

/** Keep hairlines 1px at every size. Dash arrays on these strokes are in screen px. */
export const NS = { vectorEffect: "non-scaling-stroke" } as const;

/** Deterministic PRNG so server and client render identical scatter. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* -------------------------------------------------------------------------- */
/*  Stage: a fixed-aspect drawing area, contained inside any frame aspect      */
/* -------------------------------------------------------------------------- */

interface Stage {
  w: number;
  h: number;
}
const StageContext = createContext<Stage>({ w: 160, h: 100 });

/** Convert stage (viewBox) units into CSS percentages of the stage box. */
export function useStage() {
  const { w, h } = useContext(StageContext);
  return {
    w,
    h,
    left: (x: number) => `${(x / w) * 100}%`,
    top: (y: number) => `${(y / h) * 100}%`,
    width: (v: number) => `${(v / w) * 100}%`,
    height: (v: number) => `${(v / h) * 100}%`,
  };
}

/**
 * Type scale tied to the stage width (`--su` = 1% of it) with legible floors,
 * so labels read the same in a 380px card thumbnail and a 1200px hero.
 */
export const FONT = {
  xs: "max(6px, calc(4.6px + 0.4 * var(--su)))",
  sm: "max(7px, calc(5px + 0.52 * var(--su)))",
  md: "max(8px, calc(5.5px + 0.68 * var(--su)))",
  lg: "max(9.5px, calc(6px + 1.05 * var(--su)))",
} as const;
export type FontSize = keyof typeof FONT;

const BACKDROP: CSSProperties = {
  backgroundImage: `linear-gradient(to right, ${mix(C.fg, 5)} 1px, transparent 1px), linear-gradient(to bottom, ${mix(C.fg, 5)} 1px, transparent 1px)`,
  backgroundSize: "calc(100cqw / 24) calc(100cqw / 24)",
  backgroundPosition: "center",
  maskImage: "radial-gradient(ellipse 80% 75% at 50% 50%, black 25%, transparent 88%)",
  WebkitMaskImage: "radial-gradient(ellipse 80% 75% at 50% 50%, black 25%, transparent 88%)",
};

/**
 * Root of every visual.
 * - Fills its box (default 16/10; pass `h-full w-full` to fill a framed panel of any aspect).
 * - Draws a `width × height` stage centred and contained; the SVG overflows the stage so
 *   backdrop elements (rivers, streets) bleed to the frame edges at any aspect ratio.
 * - `role="img"` when static; `role="group"` with real buttons when interactive.
 */
export function VisualFrame({
  rootRef,
  svgRef,
  interactive,
  label,
  accent,
  className,
  tag = true,
  chips = [],
  width = 160,
  height = 100,
  svg,
  overlay,
  live,
}: {
  rootRef: VisualRuntime["rootRef"];
  svgRef: VisualRuntime["svgRef"];
  /** Real controls present: root is a labelled group instead of an image. */
  interactive: boolean;
  /** Accessible description of what the visual explains. */
  label: string;
  accent: string;
  className?: string;
  tag?: boolean;
  /** Short honesty chips shown next to the tag, e.g. "Simulated telemetry". */
  chips?: string[];
  width?: number;
  height?: number;
  svg: ReactNode;
  overlay?: ReactNode;
  /** Polite live-region text for interactive state changes. */
  live?: string;
}) {
  const ratio = +(width / height).toFixed(4);
  return (
    <div
      ref={rootRef}
      role={interactive ? "group" : "img"}
      aria-label={label}
      className={cn(
        "relative isolate aspect-[16/10] w-full select-none overflow-hidden",
        // Accent: raw in dark; deepened toward ink on the light (paper) theme for contrast.
        "[--pv-accent:color-mix(in_oklab,var(--pv-accent-raw)_58%,var(--foreground))] dark:[--pv-accent:var(--pv-accent-raw)]",
        className,
      )}
      style={{ "--pv-accent-raw": accent, containerType: "size" } as CSSProperties}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0" style={BACKDROP} />
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={
          {
            "--su": `min(1cqw, calc(1cqh * ${ratio}))`,
            width: "calc(100 * var(--su))",
            aspectRatio: `${width} / ${height}`,
          } as CSSProperties
        }
      >
        <StageContext value={{ w: width, h: height }}>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${width} ${height}`}
            className="absolute inset-0 size-full overflow-visible"
            fill="none"
            aria-hidden
            focusable="false"
          >
            {svg}
          </svg>
          {overlay ? <div className="absolute inset-0">{overlay}</div> : null}
        </StageContext>
      </div>

      {chips.length > 0 || tag ? (
        <div aria-hidden className="pointer-events-none absolute bottom-[12%] right-[3%] flex items-center gap-1.5">
          {chips.map((c) => (
            <Chip key={c}>{c}</Chip>
          ))}
          {tag ? <Chip strong>Illustrative</Chip> : null}
        </div>
      ) : null}

      {interactive && live ? (
        <p className="sr-only" aria-live="polite">
          {live}
        </p>
      ) : null}
    </div>
  );
}

function Chip({ children, strong }: { children: ReactNode; strong?: boolean }) {
  return (
    <span
      className="whitespace-nowrap rounded-full border px-[0.7em] py-[0.35em] font-mono uppercase leading-none tracking-[0.16em] backdrop-blur-sm"
      style={{
        fontSize: "max(6.5px, calc(4.6px + 0.36cqw))",
        color: strong ? C.fg : C.muted,
        borderColor: strong ? mix(C.fg, 22) : C.line,
        background: mix(C.bg, 62),
      }}
    >
      {children}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  HTML overlay primitives (positioned in stage units)                        */
/* -------------------------------------------------------------------------- */

type Anchor = "start" | "middle" | "end";
type Baseline = "top" | "middle" | "bottom";
const TX: Record<Anchor, string> = { start: "0%", middle: "-50%", end: "-100%" };
const TY: Record<Baseline, string> = { top: "0%", middle: "-50%", bottom: "-100%" };

/** A decorative text label placed at stage coordinates. */
export function Label({
  x,
  y,
  children,
  anchor = "start",
  baseline = "middle",
  size = "sm",
  color = C.muted,
  mono = true,
  minor = false,
  width,
  className,
  style,
}: {
  x: number;
  y: number;
  children: ReactNode;
  anchor?: Anchor;
  baseline?: Baseline;
  size?: FontSize;
  color?: string;
  /** Mono uppercase technical label (default) or sans UI text. */
  mono?: boolean;
  /** Secondary detail: hidden when the visual is small (cards, phones). */
  minor?: boolean;
  /** Wrap within this many stage units. */
  width?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const s = useStage();
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute leading-[1.2]",
        width === undefined && "whitespace-nowrap",
        mono ? "font-mono uppercase tracking-[0.14em]" : "font-sans",
        minor && "@max-[26rem]:hidden",
        className,
      )}
      style={{
        left: s.left(x),
        top: s.top(y),
        width: width === undefined ? undefined : s.width(width),
        transform: `translate(${TX[anchor]}, ${TY[baseline]})`,
        fontSize: FONT[size],
        color,
        ...style,
      }}
    >
      {children}
    </span>
  );
}

/** An absolutely positioned HTML box covering a stage rectangle. Decorative by default. */
export function Place({
  x,
  y,
  w,
  h,
  className,
  style,
  children,
  decorative = true,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  /** Set false when the box contains real controls. */
  decorative?: boolean;
}) {
  const s = useStage();
  return (
    <div
      aria-hidden={decorative || undefined}
      className={cn("absolute", className)}
      style={{ left: s.left(x), top: s.top(y), width: s.width(w), height: s.height(h), ...style }}
    >
      {children}
    </div>
  );
}

/** A real, keyboard-operable button covering a stage rectangle (e.g. a map zone or node). */
export function Hotspot({
  x,
  y,
  w,
  h,
  label,
  pressed,
  onClick,
  onHover,
  className,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  pressed?: boolean;
  onClick?: () => void;
  /** Called with true on pointer enter / focus and false on leave / blur. */
  onHover?: (active: boolean) => void;
  className?: string;
  children?: ReactNode;
}) {
  const s = useStage();
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      onPointerEnter={onHover ? () => onHover(true) : undefined}
      onPointerLeave={onHover ? () => onHover(false) : undefined}
      onFocus={onHover ? () => onHover(true) : undefined}
      onBlur={onHover ? () => onHover(false) : undefined}
      className={cn(
        "absolute cursor-pointer rounded-md bg-transparent transition-colors duration-300 hover:bg-foreground/[0.05]",
        className,
      )}
      style={{ left: s.left(x), top: s.top(y), width: s.width(w), height: s.height(h) }}
    >
      {children}
    </button>
  );
}

/** Small "who built this" / status marker used inside UI mock-ups. */
export function Marker({ children, color = C.accent, className }: { children: ReactNode; color?: string; className?: string }) {
  return (
    <span
      className={cn("inline-flex items-center gap-[0.45em] whitespace-nowrap font-mono uppercase leading-none tracking-[0.12em]", className)}
      style={{ fontSize: FONT.xs, color }}
    >
      <span className="inline-block size-[0.55em] rotate-45" style={{ background: color }} />
      {children}
    </span>
  );
}
