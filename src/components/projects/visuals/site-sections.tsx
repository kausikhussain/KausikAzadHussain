"use client";

import type { CSSProperties, ReactNode } from "react";
import { motion } from "motion/react";
import { EASE_OUT_EXPO } from "@/components/motion/reveal";
import { C, FONT, Label, NS, Place, VisualFrame, mix, type VisualProps } from "./shared";
import { useSequence, useVisualRuntime } from "./use-visual";

/*
 * School website: a single scrolling page composed of independent section
 * components, all fed from one data module (src/data/constants.js).
 * A wireframe scrolls through the sections while the nav indicator and a page
 * map follow; the active section's data link lights up. Wireframe only.
 */

const SECTIONS = [
  { id: "hero", name: "Hero", h: 34 },
  { id: "vision", name: "Vision & mission", h: 24 },
  { id: "features", name: "Why BCRS", h: 24 },
  { id: "principal", name: "Principal", h: 22 },
  { id: "news", name: "News", h: 24 },
  { id: "gallery", name: "Gallery", h: 30 },
  { id: "footer", name: "Footer", h: 20 },
] as const;
const TOTAL = SECTIONS.reduce((a, s) => a + s.h, 0);
const STARTS = SECTIONS.map((_, i) => SECTIONS.slice(0, i).reduce((a, s) => a + s.h, 0));

const BROWSER = { x: 8, y: 13, w: 90, h: 73 };
const NAV_Y = BROWSER.y + 6;
const VIEW = { x: BROWSER.x, y: BROWSER.y + 12, w: BROWSER.w, h: BROWSER.h - 12 };
const MAP = { x: 106, y: 16, w: 10, h: 68 };
const MAP_K = MAP.h / TOTAL;
const DATA = { x: 130, y: 38, w: 26, h: 24 };
const NAV_X = (i: number) => BROWSER.x + 24 + i * 9.2;

const DURATIONS = SECTIONS.map(() => 1800);
const STATIC_STEP = 4;

const LABEL =
  "Illustrative wireframe of the Believers Church Residential School website, not a screenshot: a single page made of independent sections (hero, vision and mission, why choose the school, principal's message, news, a filterable gallery and a footer) scrolls past while the navigation indicator and a page map follow along. Every section reads its content from one data module.";

export function SiteSections({ accent, className, interactive = true, tag }: VisualProps) {
  const rt = useVisualRuntime(interactive);
  const seq = useSequence(DURATIONS, rt.playing);
  const step = rt.reduce ? STATIC_STEP : seq.step;
  const anim = !rt.reduce;
  const offset = Math.min(STARTS[step], TOTAL - VIEW.h);
  const tr = { duration: anim ? 1.1 : 0, ease: EASE_OUT_EXPO };

  const svg = (
    <>
      {/* Browser frame */}
      <rect x={BROWSER.x} y={BROWSER.y} width={BROWSER.w} height={BROWSER.h} rx={2.6} strokeWidth={1} style={{ fill: mix(C.surface2, 90), stroke: mix(C.fg, 24) }} {...NS} />
      <line x1={BROWSER.x} x2={BROWSER.x + BROWSER.w} y1={BROWSER.y + 6} y2={BROWSER.y + 6} strokeWidth={1} style={{ stroke: C.line }} {...NS} />
      <line x1={BROWSER.x} x2={BROWSER.x + BROWSER.w} y1={VIEW.y} y2={VIEW.y} strokeWidth={1} style={{ stroke: C.line }} {...NS} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={BROWSER.x + 3.4 + i * 2.4} cy={BROWSER.y + 3} r={0.75} style={{ fill: mix(C.fg, 22) }} />
      ))}
      <rect x={BROWSER.x + 18} y={BROWSER.y + 1.6} width={46} height={2.8} rx={1.4} style={{ fill: mix(C.fg, 7) }} />
      {/* Nav: logo + items */}
      <rect x={BROWSER.x + 3} y={NAV_Y + 1.7} width={8} height={2.6} rx={0.6} style={{ fill: mix(C.accent, 55) }} />
      {SECTIONS.map((s, i) => (
        <rect key={s.id} x={NAV_X(i)} y={NAV_Y + 2.5} width={6} height={1} rx={0.5} style={{ fill: mix(C.fg, i === step ? 60 : 22), transition: "fill 500ms ease" }} />
      ))}
      <motion.rect
        y={NAV_Y + 4.6}
        height={0.5}
        width={6}
        rx={0.25}
        style={{ fill: C.accent }}
        initial={false}
        animate={{ x: NAV_X(step) }}
        transition={tr}
      />

      {/* Page map */}
      {SECTIONS.map((s, i) => (
        <rect
          key={s.id}
          x={MAP.x}
          y={MAP.y + STARTS[i] * MAP_K}
          width={MAP.w}
          height={s.h * MAP_K - 0.7}
          rx={0.6}
          style={{ fill: i === step ? mix(C.accent, 35) : mix(C.fg, 9), transition: "fill 500ms ease" }}
        />
      ))}
      <motion.rect
        x={MAP.x - 1.2}
        width={MAP.w + 2.4}
        height={VIEW.h * MAP_K}
        rx={1}
        strokeWidth={1}
        style={{ stroke: mix(C.fg, 55) }}
        initial={false}
        animate={{ y: MAP.y + offset * MAP_K - 0.4 }}
        transition={tr}
        {...NS}
      />

      {/* Data module → every section */}
      {SECTIONS.map((s, i) => {
        const y = MAP.y + (STARTS[i] + s.h / 2) * MAP_K;
        const d = `M${DATA.x} ${DATA.y + DATA.h / 2} C ${DATA.x - 8} ${DATA.y + DATA.h / 2}, ${MAP.x + MAP.w + 6} ${y}, ${MAP.x + MAP.w + 0.6} ${y}`;
        const on = i === step;
        return (
          <g key={s.id}>
            <path d={d} strokeWidth={1} style={{ stroke: on ? C.accent : mix(C.fg, 16), transition: "stroke 500ms ease" }} {...NS} />
            {on && anim ? (
              <circle r={0.8} style={{ fill: C.accent }}>
                <animateMotion path={d} dur="1.2s" repeatCount="indefinite" />
              </circle>
            ) : null}
          </g>
        );
      })}
      <rect x={DATA.x} y={DATA.y} width={DATA.w} height={DATA.h} rx={2} strokeWidth={1.25} style={{ fill: mix(C.accent, 10), stroke: mix(C.accent, 60) }} {...NS} />
    </>
  );

  const overlay = (
    <>
      <Place x={VIEW.x} y={VIEW.y} w={VIEW.w} h={VIEW.h} className="overflow-hidden rounded-b-[0.5em]" style={{ fontSize: FONT.xs }}>
        <motion.div
          className="flex w-full flex-col"
          style={{ height: `${(TOTAL / VIEW.h) * 100}%` }}
          initial={false}
          animate={{ y: `${(-offset / TOTAL) * 100}%` }}
          transition={tr}
        >
          {SECTIONS.map((s, i) => (
            <section
              key={s.id}
              className="relative flex shrink-0 flex-col border-b px-[4%] py-[2.2%]"
              style={{ height: `${(s.h / TOTAL) * 100}%`, borderColor: C.line, background: s.id === "hero" ? mix(C.accent, 9) : undefined }}
            >
              <span className="font-mono uppercase tracking-[0.14em]" style={{ fontSize: FONT.xs, color: i === step ? C.accent : C.muted }}>
                {String(i + 1).padStart(2, "0")} {s.name}
              </span>
              <div className="mt-[2%] min-h-0 flex-1">
                <Wire id={s.id} />
              </div>
            </section>
          ))}
        </motion.div>
      </Place>

      <Label x={MAP.x + MAP.w / 2} y={MAP.y - 2.6} anchor="middle" size="xs" color={C.fg}>
        Page
      </Label>
      <Label x={DATA.x + DATA.w / 2} y={DATA.y + 8} anchor="middle" size="xs" color={C.fg}>
        constants.js
      </Label>
      <Label x={DATA.x + DATA.w / 2} y={DATA.y + 12.4} anchor="middle" size="xs" minor width={DATA.w - 3} mono={false} className="text-center">
        info · news · gallery · links
      </Label>
      <Label x={DATA.x + DATA.w / 2} y={DATA.y + DATA.h + 3.4} anchor="middle" size="xs" minor>
        One data module
      </Label>
    </>
  );

  return (
    <VisualFrame
      rootRef={rt.rootRef}
      svgRef={rt.svgRef}
      interactive={false}
      label={LABEL}
      accent={accent}
      className={className}
      tag={tag}
      chips={["Wireframe"]}
      svg={svg}
      overlay={overlay}
    />
  );
}

/* ---- Wireframe blocks (decorative) ---- */

const bar = (w: string, o = 18, h = "0.45em"): CSSProperties => ({ width: w, height: h, borderRadius: 999, background: mix(C.fg, o) });
const block = (o = 9): CSSProperties => ({ borderRadius: "0.3em", background: mix(C.fg, o) });

function Row({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`flex h-full gap-[3%] ${className}`}>{children}</div>;
}

function Wire({ id }: { id: (typeof SECTIONS)[number]["id"] }) {
  switch (id) {
    case "hero":
      return (
        <Row>
          <div className="flex flex-1 flex-col justify-center gap-[0.5em]">
            <div style={bar("80%", 40, "0.9em")} />
            <div style={bar("60%", 40, "0.9em")} />
            <div style={bar("70%", 16)} />
            <div className="mt-[0.3em] flex gap-[0.5em]">
              <div style={{ ...bar("28%", 0, "1.3em"), background: "var(--pv-accent)" }} />
              <div style={{ ...bar("24%", 0, "1.3em"), border: `1px solid ${mix(C.fg, 30)}` }} />
            </div>
          </div>
          <div className="w-[38%]" style={block(12)} />
        </Row>
      );
    case "vision":
      return (
        <Row>
          {[0, 1].map((k) => (
            <div key={k} className="flex flex-1 flex-col gap-[0.4em] p-[0.5em]" style={block(5)}>
              <div style={bar("45%", 35)} />
              <div style={bar("90%", 14)} />
              <div style={bar("75%", 14)} />
            </div>
          ))}
        </Row>
      );
    case "features":
      return (
        <Row>
          {[0, 1, 2].map((k) => (
            <div key={k} className="flex flex-1 flex-col gap-[0.4em] p-[0.5em]" style={block(5)}>
              <div className="size-[1.2em] rounded-full" style={{ background: mix(C.accent, 45) }} />
              <div style={bar("70%", 30)} />
              <div style={bar("90%", 12)} />
            </div>
          ))}
        </Row>
      );
    case "principal":
      return (
        <Row className="items-center">
          <div className="aspect-square h-[80%] rounded-full" style={block(14)} />
          <div className="flex flex-1 flex-col gap-[0.45em]">
            <div style={bar("35%", 35)} />
            <div style={bar("95%", 14)} />
            <div style={bar("85%", 14)} />
            <div style={bar("50%", 14)} />
          </div>
        </Row>
      );
    case "news":
      return (
        <Row>
          {[0, 1, 2].map((k) => (
            <div key={k} className="flex flex-1 flex-col gap-[0.35em]">
              <div className="flex-1" style={block(11)} />
              <div style={bar("80%", 30)} />
              <div style={bar("55%", 12)} />
            </div>
          ))}
        </Row>
      );
    case "gallery":
      return (
        <div className="flex h-full flex-col gap-[0.5em]">
          <div className="flex gap-[0.35em]">
            {[0, 1, 2, 3, 4].map((k) => (
              <div key={k} style={{ ...bar("12%", k === 0 ? 0 : 14, "0.9em"), background: k === 0 ? "var(--pv-accent)" : mix(C.fg, 12) }} />
            ))}
          </div>
          <div className="grid flex-1 grid-cols-3 grid-rows-2 gap-[0.35em]">
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <div key={k} style={block(k % 2 ? 9 : 13)} />
            ))}
          </div>
        </div>
      );
    case "footer":
      return (
        <Row>
          {[0, 1, 2].map((k) => (
            <div key={k} className="flex flex-1 flex-col gap-[0.4em]">
              <div style={bar("50%", 30)} />
              <div style={bar("70%", 12)} />
              <div style={bar("60%", 12)} />
            </div>
          ))}
          <div className="flex flex-1 flex-col gap-[0.4em]">
            <div style={bar("60%", 30)} />
            <div className="flex gap-[0.3em]">
              <div style={{ ...bar("65%", 0, "1.2em"), border: `1px solid ${mix(C.fg, 25)}` }} />
              <div style={{ ...bar("30%", 0, "1.2em"), background: "var(--pv-accent)" }} />
            </div>
          </div>
        </Row>
      );
  }
}
