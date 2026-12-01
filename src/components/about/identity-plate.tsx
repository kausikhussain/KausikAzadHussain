"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/components/motion/smooth-scroll";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";
import { coordinatesFor } from "./places";

/**
 * A designed, typographic "identity plate" in brushed metal. There is deliberately no photo:
 * the plate is clearly a graphic (monogram, instrument lines, a signal trace), never a fake portrait.
 */


/** Deterministic waveform: quiet baseline with a few sharp "events" (signal → decision). */
const TRACE = (() => {
  let s = 1027;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const W = 360;
  const H = 48;
  const mid = H / 2;
  const pulses = [62, 148, 236, 300];
  const pts: string[] = [];
  for (let x = 0; x <= W; x += 3) {
    let y = mid + (rand() - 0.5) * 3.2;
    for (const p of pulses) {
      const d = x - p;
      if (Math.abs(d) < 12) y += Math.sin((d / 12) * Math.PI) * -18 * Math.exp(-Math.abs(d) / 7);
    }
    pts.push(`${x},${y.toFixed(1)}`);
  }
  return { W, H, d: `M${pts.join(" L")}`, pulses };
})();

/** Barcode stripes derived from the name, purely ornamental. */
function stripesFor(text: string) {
  let x = 0;
  return [...text.replace(/\s+/g, "")].flatMap((ch, i) => {
    const code = ch.charCodeAt(0);
    const w = 1 + (code % 3);
    const gap = 1 + ((code >> 2) % 3);
    const stripe = { x, w, tall: i % 5 === 0 };
    x += w + gap;
    return [stripe];
  });
}

export function IdentityPlate({
  monogram,
  name,
  roles,
  location,
  study,
  className,
}: {
  monogram: string;
  name: string;
  roles: string[];
  location: string;
  study?: { credential: string; institution: string; period: string };
  className?: string;
}) {
  const reduce = useReducedMotion();
  const plateRef = useRef<HTMLElement>(null);
  const traceRef = useRef<SVGPathElement>(null);
  const coords = coordinatesFor(location);
  const stripes = stripesFor(name);
  const barcodeWidth = stripes.length ? stripes[stripes.length - 1].x + 4 : 0;

  // A bright packet runs along the trace; paused while offscreen, absent under reduced motion.
  useEffect(() => {
    const path = traceRef.current;
    const plate = plateRef.current;
    if (reduce || !path || !plate) return;
    const tween = gsap.fromTo(
      path,
      { attr: { "stroke-dashoffset": 1000 } },
      { attr: { "stroke-dashoffset": 0 }, duration: 3.6, ease: "none", repeat: -1, paused: true },
    );
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? tween.play() : tween.pause()));
    io.observe(plate);
    return () => {
      io.disconnect();
      tween.kill();
    };
  }, [reduce]);

  const rows: { term: string; lines: string[] }[] = [
    { term: "Name", lines: [name] },
    { term: "Roles", lines: roles },
    { term: "Base", lines: coords ? [location, coords] : [location] },
    ...(study ? [{ term: "Study", lines: [study.credential, `${study.institution} · ${study.period}`] }] : []),
  ];

  return (
    <figure
      ref={plateRef}
      className={cn("mat-brushed mat-edge-glow relative overflow-hidden rounded-[1.35rem] p-5 sm:p-6", className)}
    >
      <figcaption className="sr-only">Identity plate for {name}: a designed typographic graphic, not a photograph.</figcaption>

      {/* Corner screws */}
      {["left-3 top-3", "right-3 top-3", "bottom-3 left-3", "bottom-3 right-3"].map((pos) => (
        <span
          key={pos}
          aria-hidden
          className={cn(
            "absolute grid size-2.5 place-items-center rounded-full border border-foreground/20 bg-background/40",
            pos,
          )}
        >
          <span className="h-px w-1.5 rotate-45 bg-foreground/40" />
        </span>
      ))}

      <div aria-hidden className="flex items-center justify-between px-2 font-mono text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">
        <span>Identity plate</span>
        <span>Ref · 01 / Dossier</span>
      </div>

      {/* Monogram */}
      <div aria-hidden className="relative mt-4 h-[10.5rem] overflow-hidden rounded-lg border border-hairline bg-background/35 sm:h-[12rem]">
        <div className="hairline-grid absolute inset-0 opacity-50 [background-size:24px_24px]" />
        <div className="absolute inset-0 bg-[radial-gradient(70%_80%_at_30%_30%,color-mix(in_oklab,var(--signal)_16%,transparent),transparent_70%)]" />
        <span className="display-grotesk text-outline absolute -bottom-7 left-10 text-[9.5rem] leading-none opacity-50 sm:text-[11rem]">
          {monogram}
        </span>
        <span className="display-grotesk text-metal absolute -bottom-3 left-4 text-[9.5rem] leading-none sm:text-[11rem]">
          {monogram}
        </span>
        <span className="absolute right-3 top-3 font-mono text-[0.56rem] uppercase tracking-[0.2em] text-muted-foreground [writing-mode:vertical-rl]">
          signal → system
        </span>
        <span className="absolute right-3 bottom-3 size-2 rounded-full bg-signal shadow-[0_0_12px_var(--signal)]" />
      </div>

      {/* Instrument lines */}
      <dl className="mt-4 divide-y divide-hairline px-1">
        {rows.map(({ term, lines }) => (
          <div key={term} className="grid grid-cols-[4.25rem_minmax(0,1fr)] gap-3 py-2.5">
            <dt className="pt-[0.18rem] font-mono text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">{term}</dt>
            <dd className="text-[0.84rem] leading-snug text-foreground">
              {lines.map((line, i) => (
                <span
                  key={line}
                  className={cn("block", i > 0 && (term === "Base" ? "mt-0.5 font-mono text-[0.7rem] tracking-[0.08em] text-signal" : "text-ink-soft"))}
                >
                  {line}
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>

      {/* Signal trace */}
      <div aria-hidden className="mt-2 flex items-center gap-3 rounded-lg border border-hairline bg-background/40 px-3 py-2">
        <span className="font-mono text-[0.56rem] uppercase tracking-[0.2em] text-muted-foreground">Sig</span>
        <svg viewBox={`0 0 ${TRACE.W} ${TRACE.H}`} preserveAspectRatio="none" className="h-10 min-w-0 flex-1">
          {TRACE.pulses.map((p) => (
            <line key={p} x1={p} x2={p} y1={2} y2={TRACE.H - 2} stroke="var(--hairline)" strokeDasharray="2 3" />
          ))}
          <path d={TRACE.d} fill="none" stroke="var(--foreground)" strokeOpacity={0.28} strokeWidth={1} vectorEffect="non-scaling-stroke" />
          <path
            ref={traceRef}
            d={TRACE.d}
            pathLength={1000}
            fill="none"
            stroke="var(--signal)"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeDasharray="110 890"
            strokeDashoffset={380}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>

      {/* Footer: ornamental barcode */}
      <div aria-hidden className="mt-4 flex items-end justify-between gap-4 px-1">
        <svg viewBox={`0 0 ${barcodeWidth} 22`} className="h-6 w-auto max-w-[55%] text-foreground/55">
          {stripes.map((st, i) => (
            <rect key={i} x={st.x} y={st.tall ? 0 : 4} width={st.w} height={st.tall ? 22 : 18} fill="currentColor" />
          ))}
        </svg>
        <span className="text-right font-mono text-[0.54rem] uppercase leading-relaxed tracking-[0.18em] text-muted-foreground">
          Typographic plate
          <br />
          not a photograph
        </span>
      </div>
    </figure>
  );
}
