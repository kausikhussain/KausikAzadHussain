"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { EASE_OUT_EXPO } from "@/components/motion/reveal";
import { C, FONT, Label, NS, Place, VisualFrame, mix, type VisualProps } from "./shared";
import { useSequence, useVisualRuntime } from "./use-visual";

/*
 * DevDocs AI: retrieval-augmented answers with page-level citations.
 *   Ingest: PDF / DOCX / MD → page-scoped chunks (ID = doc · page · index) →
 *   embeddings (text-embedding-3-small, or a hashed offline fallback) → one
 *   ChromaDB collection queried with a user_id filter.
 *   Ask: embed the question → top 5 above a similarity floor → grounded prompt →
 *   streamed answer → citation validator keeps only IDs that were retrieved.
 *   Providers: Gemini → OpenAI → offline extractive fallback (simulated).
 * Documents, questions and answers below are made up. No scores are shown.
 */

type Provider = 0 | 1 | 2;

interface Chunk {
  id: string;
  page: number;
  doc: string;
}

/** Four pages (DOCX pages are estimated), three chunks each. */
const PAGES = [
  { doc: "PDF", label: "PDF p1" },
  { doc: "PDF", label: "PDF p2" },
  { doc: "DOCX", label: "DOCX p1" },
  { doc: "MD", label: "MD p1" },
] as const;
const CHUNKS: Chunk[] = PAGES.flatMap((p, page) =>
  [0, 1, 2].map((i) => ({ id: `${p.doc.toLowerCase()}·p${page < 2 ? page + 1 : 1}·c${i}`, page, doc: p.doc })),
);

interface Sample {
  q: string;
  /** Indexes into CHUNKS that the retriever returns (ranked). */
  hits: number[];
  answer: string;
  /** Cited chunk indexes that survive validation. */
  cites: number[];
  /** A cited ID the model invented; the validator drops it. */
  dropped?: string;
  provider: Provider;
}

const SAMPLES: readonly Sample[] = [
  {
    q: "How do I rotate the API key?",
    hits: [4, 5, 10],
    answer: "Create a new key in Settings, update the environment variable, then revoke the old key.",
    cites: [4, 10],
    dropped: "pdf·p9·c4",
    provider: 0,
  },
  {
    q: "What is the default request timeout?",
    hits: [6, 1],
    answer: "Requests time out after the default set in the client config; override it per call if needed.",
    cites: [6],
    provider: 1,
  },
  {
    q: "Which ports does the stack use?",
    hits: [9, 7, 11],
    answer: "“The API listens on the backend port and the web app is served by Nginx…” (quoted passage)",
    cites: [9, 7, 11],
    provider: 2,
  },
];

const PROVIDERS = [
  { name: "Gemini 2.5 Flash", note: "first choice" },
  { name: "OpenAI gpt-4o-mini", note: "if Gemini fails" },
  { name: "Offline fallback", note: "simulated · extractive quote" },
] as const;

/* Geometry (stage units) */
const PAGE = { x0: 30, y: 21, w: 10, h: 15, gap: 2 };
const pageX = (p: number) => PAGE.x0 + p * (PAGE.w + PAGE.gap);
const chunkBox = (k: number) => {
  const p = Math.floor(k / 3);
  const i = k % 3;
  return { x: pageX(p) + 1.2, y: PAGE.y + 1.6 + i * 4.3, w: PAGE.w - 2.4, h: 3.3 };
};
const EMBED = { x: 85, y: 28.5 };
const CHROMA = { x: 95, y: 20, w: 18, h: 17 };
const ANSWER = { x: 52, y: 50, w: 66, h: 33 };
/** Citation chips have a fixed width so their links can point at them. */
const CHIP = { w: 13, gap: 2 };
const CHIP_ROW = ANSWER.w - 4.8;
const LANE = { x: 123, y: 14 };
const PROVIDER_Y = [22, 33, 44] as const;

const STEPS = ["Ask", "Embed query", "Retrieve top-k", "Generate · stream", "Validate citations"] as const;
const DURATIONS = [900, 900, 1400, 2200, 2600];
const STATIC_STEP = 4;

const LABEL =
  "Illustrative pipeline of DevDocs AI with made-up documents and answers: PDF, DOCX and Markdown files are split page by page into chunks, embedded and stored in a ChromaDB collection filtered by user. A question is embedded, the closest chunks are retrieved and highlighted, an answer streams back, and citation chips link to the highlighted chunks; citations that were not retrieved are dropped. Generation falls back from Gemini to OpenAI to an offline extractive mode, which is simulated.";

export function RagPipeline({ accent, className, interactive = true, tag }: VisualProps) {
  const rt = useVisualRuntime(interactive);
  const [picked, setPicked] = useState<number | null>(null);
  const seq = useSequence(DURATIONS, rt.playing);
  const step = rt.reduce ? STATIC_STEP : seq.step;
  const anim = !rt.reduce;
  const qi = picked ?? (rt.reduce ? 0 : seq.loop % SAMPLES.length);
  const s = SAMPLES[qi];
  const retrieved = step >= 2;
  const citing = step >= 4;

  const ask = (i: number) => {
    setPicked(i);
    seq.restart();
  };

  const svg = (
    <>
      {/* Documents */}
      {PAGES.slice(0, 3).map((_, d) => {
        const x = 6 + d * 2.6;
        const y = 21 + d * 2.2;
        return (
          <path
            key={d}
            d={`M${x} ${y} h8 l3 3 v11 h-11 z`}
            strokeWidth={1}
            strokeLinejoin="round"
            style={{ fill: mix(C.surface2, 95), stroke: mix(C.fg, 30) }}
            {...NS}
          />
        );
      })}

      {/* Ingest links with flowing packets */}
      {[
        `M${21} 30 L${PAGE.x0 - 1} 30`,
        `M${pageX(3) + PAGE.w + 1} ${EMBED.y} L${EMBED.x - 3.4} ${EMBED.y}`,
        `M${EMBED.x + 3.4} ${EMBED.y} L${CHROMA.x - 0.6} ${EMBED.y}`,
      ].map((d, i) => (
        <g key={d}>
          <path d={d} strokeWidth={1} strokeDasharray="2 3" style={{ stroke: mix(C.fg, 28) }} {...NS} />
          {anim ? (
            <circle r={0.7} style={{ fill: mix(C.accent, 85) }}>
              <animateMotion path={d} dur="1.8s" begin={`${-i * 0.6}s`} repeatCount="indefinite" />
            </circle>
          ) : null}
        </g>
      ))}

      {/* Pages with page-scoped chunks */}
      {PAGES.map((p, pi) => (
        <rect key={p.label} x={pageX(pi)} y={PAGE.y} width={PAGE.w} height={PAGE.h} rx={1} strokeWidth={1} style={{ fill: mix(C.bg, 50), stroke: mix(C.fg, 22) }} {...NS} />
      ))}
      {CHUNKS.map((c, k) => {
        const b = chunkBox(k);
        const rank = s.hits.indexOf(k);
        const hit = retrieved && rank >= 0;
        return (
          <rect
            key={c.id}
            x={b.x}
            y={b.y}
            width={b.w}
            height={b.h}
            rx={0.5}
            strokeWidth={hit ? 1.5 : 1}
            style={{
              fill: hit ? mix(C.accent, 45) : mix(C.fg, 9),
              stroke: hit ? C.accent : "transparent",
              transition: `fill 500ms ease ${anim && hit ? rank * 140 : 0}ms, stroke 500ms ease`,
            }}
            {...NS}
          />
        );
      })}

      {/* Embedding node */}
      <circle cx={EMBED.x} cy={EMBED.y} r={3.4} strokeWidth={1.25} style={{ fill: mix(C.accent, step === 1 ? 30 : 10), stroke: C.accent, transition: "fill 400ms ease" }} {...NS} />

      {/* ChromaDB cylinder */}
      <path
        d={`M${CHROMA.x} ${CHROMA.y + 2} v${CHROMA.h - 4} a${CHROMA.w / 2} 2 0 0 0 ${CHROMA.w} 0 v-${CHROMA.h - 4}`}
        strokeWidth={1}
        style={{ fill: mix(C.surface2, 90), stroke: mix(C.fg, 30) }}
        {...NS}
      />
      <ellipse cx={CHROMA.x + CHROMA.w / 2} cy={CHROMA.y + 2} rx={CHROMA.w / 2} ry={2} strokeWidth={1} style={{ fill: mix(C.accent, step === 2 ? 30 : 10), stroke: mix(C.fg, 30), transition: "fill 400ms ease" }} {...NS} />

      {/* Query path: question → embed → Chroma → answer */}
      <path d={`M46 52 C 50 44, 78 44, ${EMBED.x} ${EMBED.y + 3.4}`} strokeWidth={1} strokeDasharray="2 3" style={{ stroke: step === 1 ? C.accent : mix(C.fg, 22), transition: "stroke 300ms ease" }} {...NS} />
      <path
        d={`M${CHROMA.x + CHROMA.w / 2} ${CHROMA.y + CHROMA.h} V${ANSWER.y - 0.6}`}
        strokeWidth={1}
        strokeDasharray="2 3"
        style={{ stroke: retrieved ? C.accent : mix(C.fg, 22), transition: "stroke 300ms ease" }}
        {...NS}
      />

      {/* Answer panel */}
      <rect x={ANSWER.x} y={ANSWER.y} width={ANSWER.w} height={ANSWER.h} rx={2} strokeWidth={1} style={{ fill: mix(C.surface2, 92), stroke: mix(C.fg, 22) }} {...NS} />

      {/* Citation → chunk links */}
      {citing
        ? s.cites.map((k, i) => {
            const b = chunkBox(k);
            const x0 = ANSWER.x + 2.4 + CHIP.w / 2 + i * (CHIP.w + CHIP.gap);
            return (
              <motion.path
                key={`${qi}-${k}`}
                d={`M${x0} ${ANSWER.y + ANSWER.h - 6} C ${x0} ${ANSWER.y - 4}, ${b.x + b.w / 2} ${b.y + 12}, ${b.x + b.w / 2} ${b.y + b.h}`}
                strokeWidth={0.3}
                style={{ stroke: mix(C.accent, 70) }}
                initial={anim ? { pathLength: 0 } : false}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.9, delay: anim ? 0.2 + i * 0.15 : 0, ease: EASE_OUT_EXPO }}
              />
            );
          })
        : null}

      {/* Provider lane */}
      <rect x={LANE.x} y={LANE.y} width={33} height={38} rx={2} strokeWidth={1} style={{ fill: mix(C.bg, 55), stroke: C.line }} {...NS} />
      {PROVIDER_Y.map((y, i) => {
        const on = step >= 3 && s.provider === i;
        const skipped = step >= 3 && i < s.provider;
        return (
          <g key={i}>
            {i > 0 ? (
              <line x1={LANE.x + 3.5} x2={LANE.x + 3.5} y1={PROVIDER_Y[i - 1] + 1.6} y2={y - 1.6} strokeWidth={1} strokeDasharray="2 2" style={{ stroke: mix(C.fg, 28) }} {...NS} />
            ) : null}
            <circle
              cx={LANE.x + 3.5}
              cy={y}
              r={1.4}
              strokeWidth={1}
              strokeDasharray={i === 2 ? "2 2" : undefined}
              style={{
                fill: on ? (i === 2 ? C.warning : C.accent) : C.bg,
                stroke: skipped ? mix(C.fg, 25) : i === 2 ? C.warning : mix(C.fg, 45),
                transition: "fill 400ms ease",
              }}
              {...NS}
            />
          </g>
        );
      })}
    </>
  );

  const words = s.answer.split(" ");

  const overlay = (
    <>
      <Label x={6} y={17.5} size="xs" color={C.fg}>
        Docs
      </Label>
      <Label x={6} y={39.5} size="xs" minor>
        PDF · DOCX · MD
      </Label>
      <Label x={PAGE.x0} y={17.5} size="xs" color={C.fg}>
        Page-scoped chunks
      </Label>
      {PAGES.map((p, pi) => (
        <Label key={p.label} x={pageX(pi) + PAGE.w / 2} y={PAGE.y + PAGE.h + 2.2} anchor="middle" size="xs" minor>
          {p.label}
        </Label>
      ))}
      <Label x={EMBED.x} y={EMBED.y - 5} anchor="middle" baseline="bottom" size="xs" color={C.fg}>
        Embed
      </Label>
      <Label x={CHROMA.x + CHROMA.w / 2} y={CHROMA.y - 1.6} anchor="middle" baseline="bottom" size="xs" color={C.fg}>
        ChromaDB
      </Label>
      <Label x={CHROMA.x + CHROMA.w / 2} y={CHROMA.y + 10} anchor="middle" size="xs" minor>
        user_id filter
      </Label>
      <Label x={CHROMA.x + CHROMA.w / 2 + 1.4} y={44.5} size="xs" color={retrieved ? C.accent : C.muted} minor>
        Top-k · threshold
      </Label>

      {/* Questions */}
      <Label x={6} y={47.5} size="xs" color={C.fg}>
        Ask
      </Label>
      <Place x={6} y={50} w={40} h={30} decorative={!rt.interactive} className="flex flex-col gap-[0.4em]">
        {SAMPLES.map((q, i) => {
          const on = i === qi;
          const cls =
            "w-full truncate rounded-full border px-[0.8em] py-[0.45em] text-left font-sans leading-none transition-colors duration-300";
          const st = {
            fontSize: FONT.xs,
            borderColor: on ? mix(C.accent, 70) : C.line,
            background: on ? mix(C.accent, 14) : mix(C.bg, 50),
            color: on ? C.fg : C.soft,
          };
          return rt.interactive ? (
            <button
              key={q.q}
              type="button"
              aria-pressed={on}
              aria-label={`Replay retrieval for: ${q.q}`}
              onClick={() => ask(i)}
              className={`${cls} cursor-pointer hover:bg-foreground/[0.06]`}
              style={st}
            >
              {q.q}
            </button>
          ) : (
            <span key={q.q} aria-hidden className={cls} style={st}>
              {q.q}
            </span>
          );
        })}
      </Place>

      {/* Answer */}
      <Label x={ANSWER.x + 2.4} y={ANSWER.y + 3} size="xs" color={C.muted}>
        {STEPS[step]}
      </Label>
      <Place x={ANSWER.x + 2.4} y={ANSWER.y + 5.6} w={ANSWER.w - 4.8} h={ANSWER.h - 14} className="overflow-hidden font-sans">
        <p style={{ fontSize: FONT.sm, lineHeight: 1.35, color: C.fg }}>
          {step >= 3
            ? words.map((w, i) => (
                <motion.span
                  key={`${qi}-${seq.loop}-${i}`}
                  initial={anim ? { opacity: 0 } : false}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.2, delay: anim ? i * 0.09 : 0 }}
                >
                  {w}{" "}
                </motion.span>
              ))
            : <span style={{ color: C.muted }}>…</span>}
        </p>
      </Place>
      <Place x={ANSWER.x + 2.4} y={ANSWER.y + ANSWER.h - 8} w={ANSWER.w - 4.8} h={6} className="flex items-center overflow-hidden" style={{ columnGap: `${(CHIP.gap / CHIP_ROW) * 100}%` }}>
        {citing
          ? s.cites.map((k) => (
              <span
                key={k}
                className="shrink-0 truncate whitespace-nowrap rounded-full px-[0.6em] py-[0.3em] text-center font-mono leading-none"
                style={{ width: `${(CHIP.w / CHIP_ROW) * 100}%`, fontSize: FONT.xs, background: mix(C.accent, 22), color: C.fg, border: `1px solid ${mix(C.accent, 60)}` }}
              >
                {CHUNKS[k].id}
              </span>
            ))
          : null}
        {citing && s.dropped ? (
          <span
            className="whitespace-nowrap rounded-full px-[0.6em] py-[0.3em] font-mono leading-none line-through @max-[26rem]:hidden"
            style={{ fontSize: FONT.xs, color: C.muted, border: `1px dashed ${mix(C.fg, 30)}` }}
          >
            {s.dropped} · not retrieved
          </span>
        ) : null}
      </Place>

      {/* Provider lane */}
      <Label x={LANE.x + 2} y={LANE.y + 3.4} size="xs" color={C.fg}>
        Provider
      </Label>
      {PROVIDERS.map((p, i) => {
        const on = step >= 3 && s.provider === i;
        return (
          <Label key={p.name} x={LANE.x + 6.4} y={PROVIDER_Y[i] - 1.4} size="xs" color={on ? (i === 2 ? C.warning : C.fg) : C.muted}>
            {p.name}
          </Label>
        );
      })}
      {PROVIDERS.map((p, i) => (
        <Label key={p.note} x={LANE.x + 6.4} y={PROVIDER_Y[i] + 2.1} size="xs" mono={false} minor color={i === 2 ? C.warning : C.muted}>
          {p.note}
        </Label>
      ))}
    </>
  );

  return (
    <VisualFrame
      rootRef={rt.rootRef}
      svgRef={rt.svgRef}
      interactive={rt.interactive}
      label={rt.interactive ? `${LABEL} Use the sample question buttons to replay retrieval.` : LABEL}
      accent={accent}
      className={className}
      tag={tag}
      chips={["Illustrative pipeline"]}
      svg={svg}
      overlay={overlay}
      live={picked !== null ? `Retrieval replayed for: ${SAMPLES[picked].q}` : undefined}
    />
  );
}
