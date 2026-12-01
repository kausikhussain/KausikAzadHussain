"use client";

import {
  createContext,
  Fragment,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { ArrowDownRight, ArrowRight } from "lucide-react";
import { profile } from "@/content";
import { DURATION, EASE_OUT_EXPO } from "@/components/motion/reveal";
import { useIntroGate } from "@/components/intro/intro-state";
import { SECTION_IDS } from "@/components/scene/choreography";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------------------------------
 * Derived copy. Every fact comes from `profile`; only presentation is decided here.
 * -----------------------------------------------------------------------------------------------*/

/** Word of the manifesto set in Instrument Serif italic with the signal gradient. Purely stylistic:
 *  if the manifesto changes and the word is gone, the lines simply render without it. */
const EMPHASIS = "future";

/** "Computer Science & Engineering" → "CSE" */
function initialism(value: string): string {
  return value
    .split(/\s+/)
    .filter((word) => /^[A-Z]/.test(word))
    .map((word) => word[0])
    .join("");
}

/** e.g. "B.Tech CSE · 2027 · Jajpur, Odisha" */
function buildStatusLine(): string {
  const parts: string[] = [];
  const degree = profile.education[0];
  if (degree) {
    const [award, field] = degree.credential.split(/,\s*/);
    parts.push(field ? `${award} ${initialism(field)}` : award);
    const graduation = degree.period.split(/[–-]/).pop()?.trim();
    if (graduation) parts.push(graduation);
  }
  parts.push(profile.location.split(/,\s*/).slice(0, 2).join(", "));
  return parts.join(" · ");
}

const STATUS_LINE = buildStatusLine();

/**
 * The manifesto as four display lines: each content line splits after its first word
 * ("Engineering" / "the future.", "Designing" / "what's next.").
 */
type Treatment = "solid" | "ghost";
interface DisplayLine {
  words: { text: string; emphasised: boolean }[];
  treatment: Treatment;
  /** Horizontal placement per breakpoint (indent), tuned to cross the sculpture. */
  indent: string;
}

const INDENTS = ["", "pl-[9%] md:pl-[16%] lg:pl-[19%]", "pl-[14%] md:pl-[22%] lg:pl-[31%]", "md:pl-[8%] lg:pl-[24%]"];

const DISPLAY_LINES: DisplayLine[] = profile.manifesto.flatMap((line, li) => {
  const [first, ...rest] = line.split(" ");
  const toWords = (s: string) =>
    s
      .split(" ")
      .filter(Boolean)
      .map((text) => ({ text, emphasised: text.replace(/[^a-z]/gi, "").toLowerCase() === EMPHASIS }));
  const out: DisplayLine[] = [{ words: toWords(first), treatment: li === 1 ? "ghost" : "solid", indent: INDENTS[li * 2] ?? "" }];
  if (rest.length) out.push({ words: toWords(rest.join(" ")), treatment: "solid", indent: INDENTS[li * 2 + 1] ?? "" });
  return out;
});

/** Accessible name of the h1: the full name, then the manifesto. */
const HERO_TITLE = `${profile.name} — ${profile.manifesto.join(" ")}`;

const SECTION_TOTAL = String(SECTION_IDS.length).padStart(2, "0");

/*
 * Entrance timeline (seconds after the gate opens). Everything has started by ~0.9 s and settles by
 * ~1.7 s. The gate opens right after hydration, or, on a first visit, as the intro overlay starts
 * to wipe away (`intro:done`), so the hero is revealed into motion rather than already settled.
 */
const T = {
  chrome: 0,
  label: 0.05,
  line: 0.12,
  lineStagger: 0.09,
  statement: 0.55,
  actions: 0.68,
  identity: 0.62,
  cue: 0.9,
} as const;

/* -------------------------------------------------------------------------------------------------
 * Brand icons. lucide-react v1 ships no brand marks, so these are inline (simple-icons geometry).
 * Exported so the contact section and footer use the exact same marks.
 * -----------------------------------------------------------------------------------------------*/

export type BrandName = "github" | "linkedin" | "leetcode";

const BRAND_PATHS: Record<BrandName, string> = {
  github:
    "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12",
  linkedin:
    "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
  leetcode:
    "M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z",
};

export const BRAND_LABELS: Record<BrandName, string> = {
  github: "GitHub",
  linkedin: "LinkedIn",
  leetcode: "LeetCode",
};

export function BrandIcon({ name, className }: { name: BrandName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={cn("size-4 fill-current", className)}>
      <path d={BRAND_PATHS[name]} />
    </svg>
  );
}

/** Social profiles in display order, read from content. */
export const SOCIALS: { name: BrandName; href: string }[] = [
  { name: "github", href: profile.links.github },
  { name: "linkedin", href: profile.links.linkedin },
  { name: "leetcode", href: profile.links.leetcode },
];

/* -------------------------------------------------------------------------------------------------
 * Motion helpers. Every entrance is driven by one gate (see `useIntroGate`), shared via context,
 * so the whole hero waits for the intro together and never longer than ~1.7 s.
 * -----------------------------------------------------------------------------------------------*/

const GateContext = createContext(true);

function useEntrance() {
  const ready = useContext(GateContext);
  return ready ? "show" : "hidden";
}

/** Fade + rise. Static with reduced motion. */
function Rise({
  delay,
  children,
  className,
  as = "div",
}: {
  delay: number;
  children: ReactNode;
  className?: string;
  as?: "div" | "span" | "p";
}) {
  const reduce = useReducedMotion();
  const animate = useEntrance();
  if (reduce) {
    const Static = as;
    return <Static className={className}>{children}</Static>;
  }
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      initial="hidden"
      animate={animate}
      variants={{
        hidden: { opacity: 0, y: 16 },
        show: { opacity: 1, y: 0, transition: { duration: DURATION.base, ease: EASE_OUT_EXPO, delay } },
      }}
    >
      {children}
    </Comp>
  );
}

/**
 * Line-mask reveal: the line slides up from behind a clip. One mask per line, so words keep
 * their kerning. The mask carries a little em-based padding so italic overhangs never clip.
 */
function Mask({
  delay,
  duration = DURATION.slow,
  children,
  className,
  innerClassName,
}: {
  delay: number;
  duration?: number;
  children: ReactNode;
  className?: string;
  innerClassName?: string;
}) {
  const reduce = useReducedMotion();
  const animate = useEntrance();
  if (reduce) {
    return (
      <span className={cn("block", className)}>
        <span className={cn("inline-block", innerClassName)}>{children}</span>
      </span>
    );
  }
  return (
    <span className={cn("block overflow-hidden", className)}>
      <motion.span
        className={cn("inline-block will-change-transform", innerClassName)}
        initial="hidden"
        animate={animate}
        variants={{
          hidden: { y: "112%", rotate: 2.5 },
          show: { y: "0%", rotate: 0, transition: { duration, ease: EASE_OUT_EXPO, delay } },
        }}
      >
        {children}
      </motion.span>
    </span>
  );
}

/** A hairline that draws from the left. */
function DrawLine({ delay, className }: { delay: number; className?: string }) {
  const reduce = useReducedMotion();
  const animate = useEntrance();
  if (reduce) return <span className={className} />;
  return (
    <motion.span
      className={cn("origin-left", className)}
      initial="hidden"
      animate={animate}
      variants={{
        hidden: { scaleX: 0 },
        show: { scaleX: 1, transition: { duration: DURATION.slow, ease: EASE_OUT_EXPO, delay } },
      }}
    />
  );
}

/**
 * Anchor that leans toward a mouse cursor. Ignores touch and pen input entirely and
 * stays still with reduced motion, so it only ever runs on fine pointers.
 */
function MagneticLink({
  href,
  className,
  children,
  strength = 0.3,
  cursorLabel,
}: {
  href: string;
  className?: string;
  children: ReactNode;
  strength?: number;
  cursorLabel?: string;
}) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 240, damping: 18, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 240, damping: 18, mass: 0.4 });

  const onPointerMove = (event: ReactPointerEvent<HTMLAnchorElement>) => {
    if (reduce || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - (rect.left + rect.width / 2)) * strength);
    y.set((event.clientY - (rect.top + rect.height / 2)) * strength);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.a
      href={href}
      className={className}
      data-cursor="link"
      data-cursor-label={cursorLabel}
      style={reduce ? undefined : { x: springX, y: springY }}
      onPointerMove={onPointerMove}
      onPointerLeave={reset}
      onBlur={reset}
    >
      {children}
    </motion.a>
  );
}

/**
 * Live pointer readout for the instrument panel. Writes straight to the DOM (no React state per
 * move), so it costs nothing and never affects hydration: the server markup is the resting value.
 */
function PointerReadout({ className }: { className?: string }) {
  const xRef = useRef<HTMLSpanElement>(null);
  const yRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0;
    let px = 0;
    let py = 0;
    const fmt = (v: number) => `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(3)}`;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      px = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      py = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (xRef.current) xRef.current.textContent = fmt(px);
        if (yRef.current) yRef.current.textContent = fmt(py);
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);
  return (
    <span className={cn("tabular-nums", className)}>
      X <span ref={xRef}>+0.000</span> <span className="text-signal">/</span> Y <span ref={yRef}>+0.000</span>
    </span>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Hero
 * -----------------------------------------------------------------------------------------------*/

export function Hero() {
  const ready = useIntroGate();

  return (
    <GateContext.Provider value={ready}>
      <section
        id="hero"
        aria-labelledby="hero-title"
        className="relative isolate flex min-h-[100svh] flex-col overflow-hidden"
      >
        <HeroBackdrop />

        <div className="container-wide relative flex flex-1 flex-col pb-6 pt-24 md:pt-28 lg:pb-8">
          {/* Instrument panel: figure caption, availability, live pointer and section index. */}
          <Rise
            delay={T.chrome}
            className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-foreground/10 pb-3"
          >
            <p className="label-mono flex items-center gap-3 text-[0.62rem] text-ink-soft">
              <span aria-hidden className="inline-block size-1.5 rounded-full bg-signal shadow-[0_0_10px_var(--signal)]" />
              <span aria-hidden>Fig. 01 — Monolith / Realtime</span>
            </p>
            <p className="inline-flex min-h-7 max-w-full items-center gap-2 rounded-2xl border border-success/30 bg-success/10 px-3 py-1 font-mono text-[0.62rem] uppercase leading-snug tracking-[0.14em] text-success">
              <span aria-hidden className="relative flex size-1.5 shrink-0">
                <span className="absolute inset-0 rounded-full bg-success opacity-60 motion-safe:animate-[ping_2.6s_cubic-bezier(0,0,0.2,1)_infinite]" />
                <span className="relative size-1.5 rounded-full bg-success" />
              </span>
              <span>{profile.availability}</span>
            </p>
            <p aria-hidden className="label-mono hidden items-center gap-5 text-[0.62rem] text-ink-soft lg:flex">
              <PointerReadout />
              <span className="h-3 w-px bg-foreground/20" />
              <span>
                <span className="text-foreground">01</span> / {SECTION_TOTAL} · Hero
              </span>
            </p>
          </Rise>

          {/* One h1 for the page: its accessible name is the full name plus the manifesto. The
              visual composition (identity label + four masked display lines) is aria-hidden. */}
          <h1 id="hero-title" className="mt-8 md:mt-10 lg:mt-[clamp(1.25rem,3.2vh,2.75rem)]">
            <span className="sr-only">{HERO_TITLE}</span>
            <span aria-hidden="true" className="block">
              <Rise as="span" delay={T.label} className="label-mono flex items-center gap-3 text-ink-soft">
                <DrawLine delay={T.label} className="block h-px w-10 bg-signal" />
                <span className="text-foreground/85">{profile.name}</span>
                <span className="hidden text-ink-soft sm:inline">— {STATUS_LINE}</span>
              </Rise>
              <span className="mt-4 block md:mt-5">
                {DISPLAY_LINES.map((line, i) => (
                  <Mask
                    key={i}
                    delay={T.line + i * T.lineStagger}
                    className={cn("-mb-[0.06em] pb-[0.06em]", line.indent)}
                    innerClassName={cn(
                      "display-grotesk whitespace-nowrap text-[clamp(2.15rem,9.6vw,3.6rem)] md:text-[clamp(3.4rem,8.4vw,6.4rem)] lg:text-[clamp(5rem,7.35vw,8.9rem)]",
                      line.treatment === "ghost"
                        ? "text-outline [-webkit-text-stroke-width:1.25px]"
                        : "text-foreground [text-shadow:0_2px_40px_color-mix(in_oklab,var(--background)_55%,transparent)]",
                    )}
                  >
                    {line.words.map((word, w) => (
                      <Fragment key={w}>
                        {w > 0 ? " " : null}
                        {word.emphasised ? (
                          <span className="display text-gradient-signal inline-block pr-[0.06em] text-[1.12em] normal-case italic leading-[0.8] tracking-[-0.02em]">
                            {word.text}
                          </span>
                        ) : (
                          word.text
                        )}
                      </Fragment>
                    ))}
                  </Mask>
                ))}
              </span>
            </span>
          </h1>

          {/* Lower composition: identity · statement + actions · profiles + scroll cue. */}
          <div className="mt-auto grid gap-x-8 gap-y-8 pt-10 md:grid-cols-12 md:pt-12 lg:pt-[clamp(1.5rem,4vh,3.5rem)]">
            <Rise delay={T.identity} className="md:col-span-5 lg:col-span-3 lg:self-end">
              <p aria-hidden className="display-grotesk text-metal text-[2.6rem] leading-none md:text-[3rem]">
                {profile.shortName}
              </p>
              <p className="mt-3 flex flex-col gap-y-1 font-mono text-[0.68rem] uppercase leading-snug tracking-[0.16em] text-ink-soft">
                {profile.roles.map((role, i) => (
                  <Fragment key={role}>
                    {i > 0 ? <span className="sr-only"> · </span> : null}
                    <span className="flex items-center gap-2 whitespace-nowrap">
                      <span aria-hidden className="text-signal">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {role}
                    </span>
                  </Fragment>
                ))}
              </p>
            </Rise>

            <div className="md:col-span-7 lg:col-span-5 lg:col-start-5">
              <Rise delay={T.statement}>
                <p className="max-w-[36rem] text-[1.05rem] leading-relaxed text-foreground/85 md:text-[1.12rem]">
                  {profile.headline}
                </p>
              </Rise>
              <Rise delay={T.actions} className="mt-6 flex flex-wrap items-center gap-3">
                <MagneticLink
                  href="#projects"
                  cursorLabel="View"
                  className="group inline-flex h-12 items-center gap-3 rounded-full bg-signal pl-6 pr-2 text-sm font-medium text-signal-ink shadow-[var(--glow)] transition-colors hover:bg-signal/90"
                >
                  Explore My Work
                  <span className="grid size-8 place-items-center rounded-full bg-signal-ink/10 transition-transform duration-500 ease-out-expo group-hover:rotate-45">
                    <ArrowDownRight aria-hidden className="size-4" />
                  </span>
                </MagneticLink>
                <MagneticLink
                  href="#about"
                  className="mat-frost group inline-flex h-12 items-center gap-2 rounded-full px-6 text-sm font-medium text-foreground transition-colors hover:border-foreground/40"
                >
                  About Me
                  <ArrowRight
                    aria-hidden
                    className="size-4 transition-transform duration-500 ease-out-expo group-hover:translate-x-0.5"
                  />
                </MagneticLink>
              </Rise>
            </div>

            <Rise
              delay={T.cue}
              className="flex items-end justify-between gap-6 md:col-span-12 lg:col-span-3 lg:col-start-10 lg:flex-col lg:items-end lg:justify-end"
            >
              <ul className="flex items-center gap-1" aria-label="Profiles">
                {SOCIALS.map(({ name, href }) => (
                  <li key={name}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${BRAND_LABELS[name]} (opens in a new tab)`}
                      className="grid size-11 place-items-center rounded-full border border-transparent text-muted-foreground transition-colors hover:border-hairline hover:text-foreground"
                    >
                      <BrandIcon name={name} className="size-[1.05rem]" />
                    </a>
                  </li>
                ))}
              </ul>
              <a
                href="#about"
                className="group -mr-2 flex min-h-11 items-center gap-4 rounded-md px-2 py-1"
                aria-label="Scroll to About"
              >
                <span aria-hidden className="label-mono text-[0.62rem] transition-colors group-hover:text-foreground">
                  Scroll · Enter the core
                </span>
                <span aria-hidden className="relative block h-12 w-px overflow-hidden bg-hairline">
                  <span className="absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-transparent via-signal to-transparent motion-safe:animate-scroll-cue motion-reduce:hidden" />
                </span>
              </a>
            </Rise>
          </div>
        </div>
      </section>
    </GateContext.Provider>
  );
}

/**
 * Legibility scrims and the instrument frame around the realtime sculpture. Works the same over
 * the live 3D scene and over its static poster, so the hero always reads as a finished composition.
 */
function HeroBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      {/* Phones/tablets: the sculpture sits behind the type, so the whole frame is veiled evenly,
          then more strongly under the reading copy at the bottom. */}
      <div className="absolute inset-0 bg-background/45 lg:bg-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-[58%] bg-linear-to-t from-background via-background/80 to-transparent lg:h-[42%] lg:from-background/95 lg:via-background/55" />
      <div className="absolute inset-y-0 left-0 hidden w-[38%] bg-linear-to-r from-background/70 to-transparent lg:block" />
      <div className="absolute inset-x-0 top-0 h-36 bg-linear-to-b from-background/80 to-transparent" />

      {/* Measurement plane, masked around the sculpture. */}
      <div className="hairline-grid absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_34%_44%_at_66%_46%,black,transparent_75%)] max-lg:hidden" />

      {/* Instrument frame: corner brackets, a vertical scale and the section index rail (desktop). */}
      <div className="absolute inset-x-6 bottom-6 top-20 hidden lg:block">
        <span className="absolute left-0 top-0 size-5 border-l border-t border-foreground/25" />
        <span className="absolute right-0 top-0 size-5 border-r border-t border-foreground/25" />
        <span className="absolute bottom-0 left-0 size-5 border-b border-l border-foreground/25" />
        <span className="absolute bottom-0 right-0 size-5 border-b border-r border-foreground/25" />
      </div>
      <div className="absolute right-6 top-1/2 hidden -translate-y-1/2 flex-col items-end gap-2.5 lg:flex">
        {SECTION_IDS.map((id, i) => (
          <span key={id} className="flex items-center gap-2">
            <span className={cn("font-mono text-[0.55rem] tracking-[0.2em]", i === 0 ? "text-signal" : "text-foreground/25")}>
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className={cn("h-px", i === 0 ? "w-6 bg-signal" : "w-3 bg-foreground/25")} />
          </span>
        ))}
      </div>
      <div className="absolute bottom-16 left-6 top-28 hidden w-3 flex-col justify-between lg:flex">
        {Array.from({ length: 24 }, (_, i) => (
          <span key={i} className={cn("h-px bg-foreground/25", i % 4 === 0 ? "w-3" : "w-1.5")} />
        ))}
      </div>
      {/* Crosshair at the core, matching the camera's film offset. */}
      <div className="absolute left-[65%] top-[46%] hidden lg:block">
        <span className="absolute -left-6 top-0 h-px w-12 bg-foreground/20" />
        <span className="absolute -top-6 left-0 h-12 w-px bg-foreground/20" />
        <span className="label-mono absolute left-4 top-3 whitespace-nowrap text-[0.55rem] text-foreground/40">core · 00</span>
      </div>
    </div>
  );
}
