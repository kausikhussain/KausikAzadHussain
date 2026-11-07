"use client";

import {
  createContext,
  Fragment,
  useContext,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { ArrowDownRight, ArrowRight } from "lucide-react";
import { profile } from "@/content";
import { DURATION, EASE_OUT_EXPO } from "@/components/motion/reveal";
import { useIntroGate } from "@/components/intro/intro-state";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------------------------------
 * Derived copy. Every fact comes from `profile`; only presentation is decided here.
 * -----------------------------------------------------------------------------------------------*/

/** Word in the statement that gets the italic + signal treatment. Purely stylistic: if the headline
 *  changes and the word is gone, the statement simply renders without emphasis. */
const EMPHASIS = "intelligent";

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

/** The statement as words, flagged for emphasis. */
const STATEMENT_WORDS = profile.headline.split(" ").map((word) => ({
  word,
  emphasised: word.replace(/[^a-z]/gi, "").toLowerCase() === EMPHASIS,
}));

/** Accessible name of the h1: the full name, then the statement. */
const HERO_TITLE = `${profile.name} — ${profile.headline}`;

/*
 * Entrance timeline (seconds after the gate opens). Everything has started by 0.75 s and settles by
 * ~1.5 s. The gate opens right after hydration, or, on a first visit, as the intro overlay starts
 * to wipe away (`intro:done`), so the hero is revealed into motion rather than already settled.
 */
const T = {
  status: 0,
  nameLabel: 0.04,
  name: 0.1,
  roles: 0.3,
  statement: 0.38,
  wordStagger: 0.03,
  intro: 0.5,
  actions: 0.6,
  chrome: 0.75,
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
 * Line-mask reveal: the content slides up from behind a clip. One mask per call, so a whole word
 * keeps its kerning (per-letter splitting would break pairs like "KA").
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
      <span className={cn("inline-block", className)}>
        <span className={cn("inline-block", innerClassName)}>{children}</span>
      </span>
    );
  }
  return (
    <span className={cn("inline-block overflow-hidden", className)}>
      <motion.span
        className={cn("inline-block will-change-transform", innerClassName)}
        initial="hidden"
        animate={animate}
        variants={{
          hidden: { y: "110%" },
          show: { y: "0%", transition: { duration, ease: EASE_OUT_EXPO, delay } },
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
  strength = 0.28,
}: {
  href: string;
  className?: string;
  children: ReactNode;
  strength?: number;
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
      style={reduce ? undefined : { x: springX, y: springY }}
      onPointerMove={onPointerMove}
      onPointerLeave={reset}
      onBlur={reset}
    >
      {children}
    </motion.a>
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

        <div className="container-x relative flex flex-1 flex-col justify-center pb-14 pt-28 md:pt-32 lg:pb-16">
          <div className="min-w-0 max-w-2xl lg:w-[60%] lg:max-w-none">
            {/* Status row */}
            <Rise delay={T.status} className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <p className="label-mono text-ink-soft">{STATUS_LINE}</p>
              <p className="inline-flex h-7 items-center gap-2 rounded-full border border-success/30 bg-success/10 px-3 font-mono text-[0.66rem] uppercase tracking-[0.16em] text-success">
                <span aria-hidden className="relative flex size-1.5">
                  <span className="absolute inset-0 rounded-full bg-success opacity-60 motion-safe:animate-[ping_2.6s_cubic-bezier(0,0,0.2,1)_infinite]" />
                  <span className="relative size-1.5 rounded-full bg-success" />
                </span>
                <span aria-hidden>Open to SWE &amp; AI roles</span>
                <span className="sr-only">{profile.availability}</span>
              </p>
            </Rise>

            {/* One h1 for the page. Visually it leads with KAUSIK; its accessible name is the
                full name plus the statement, which is drawn (aria-hidden) further down. */}
            <h1 id="hero-title" className="mt-10 md:mt-12">
              <span className="sr-only">{HERO_TITLE}</span>
              <span aria-hidden="true" className="block">
                <Rise as="span" delay={T.nameLabel} className="label-mono flex items-center gap-3 text-ink-soft">
                  <DrawLine delay={T.nameLabel} className="block h-px w-8 bg-signal" />
                  {profile.name}
                </Rise>
                {/* Sized on the mask itself so its em-based padding matches the glyphs. Caps of
                    Instrument Serif run ~3.1em for six letters: 24vw keeps it inside a 360px
                    column with room to spare; 14.5vw keeps it inside the 60% column on desktop. */}
                <Mask
                  delay={T.name}
                  className="display mt-3 block whitespace-nowrap pt-[0.04em] text-[clamp(4rem,24vw,9.5rem)] uppercase leading-[0.86] tracking-[-0.03em] text-foreground md:mt-4 lg:text-[clamp(7rem,14.5vw,11rem)] lg:tracking-[-0.035em]"
                >
                  {profile.shortName}
                </Mask>
              </span>
            </h1>

            {/* Roles. Phones: a stacked credits block (the joined line would wrap mid-list with a
                dangling separator). sm+: one line, joined with signal-coloured " · ". */}
            <Rise delay={T.roles} className="mt-5 md:mt-7">
              <p className="flex flex-col gap-y-1 font-mono text-[0.72rem] uppercase leading-snug tracking-[0.14em] text-ink-soft sm:flex-row sm:flex-wrap sm:items-baseline sm:text-[0.78rem]">
                {profile.roles.map((role, i) => (
                  <Fragment key={role}>
                    {i > 0 ? (
                      <span aria-hidden className="hidden whitespace-pre text-signal sm:inline">
                        {" · "}
                      </span>
                    ) : null}
                    <span className="whitespace-nowrap">{role}</span>
                  </Fragment>
                ))}
              </p>
            </Rise>

            {/* Statement: already part of the h1's accessible name, so hidden from AT here. */}
            <p
              aria-hidden="true"
              className="display mt-7 max-w-[19ch] text-[clamp(2rem,4.2vw,3.4rem)] leading-[1.02] text-foreground sm:max-w-[22ch] md:mt-9"
            >
              {STATEMENT_WORDS.map(({ word, emphasised }, i) => (
                <Fragment key={`${word}-${i}`}>
                  <Mask
                    delay={T.statement + i * T.wordStagger}
                    duration={0.95}
                    className="-mb-[0.14em] pb-[0.14em] align-bottom"
                    innerClassName={emphasised ? "italic text-gradient-signal pr-[0.08em]" : undefined}
                  >
                    {word}
                  </Mask>
                  {i < STATEMENT_WORDS.length - 1 ? " " : null}
                </Fragment>
              ))}
            </p>

            <Rise delay={T.intro} className="mt-6">
              <p className="max-w-[34rem] text-base leading-relaxed text-muted-foreground md:text-[1.05rem]">
                {profile.intro}
              </p>
            </Rise>

            <Rise delay={T.actions} className="mt-9 flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
              <div className="flex flex-wrap items-center gap-3">
                <MagneticLink
                  href="#projects"
                  className="group inline-flex h-12 items-center gap-3 rounded-full bg-signal pl-6 pr-2 text-sm font-medium text-signal-ink shadow-[var(--glow)] transition-colors hover:bg-signal/90"
                >
                  Explore My Work
                  <span className="grid size-8 place-items-center rounded-full bg-signal-ink/10 transition-transform duration-500 ease-out-expo group-hover:rotate-45">
                    <ArrowDownRight aria-hidden className="size-4" />
                  </span>
                </MagneticLink>
                <MagneticLink
                  href="#about"
                  className="group inline-flex h-12 items-center gap-2 rounded-full border border-foreground/20 px-6 text-sm font-medium text-foreground transition-colors hover:border-foreground/50 hover:bg-foreground/5"
                >
                  About Me
                  <ArrowRight
                    aria-hidden
                    className="size-4 transition-transform duration-500 ease-out-expo group-hover:translate-x-0.5"
                  />
                </MagneticLink>
              </div>

              <span aria-hidden className="hidden h-8 w-px bg-hairline sm:block" />

              <ul className="flex items-center gap-1.5" aria-label="Profiles">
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
            </Rise>
          </div>
        </div>

        {/* Bottom chrome: scroll cue + figure caption */}
        <Rise delay={T.chrome} className="container-x relative flex items-end justify-between pb-6 md:pb-8">
          <a
            href="#about"
            className="group -ml-2 flex min-h-11 items-center gap-4 rounded-md px-2 py-1"
            aria-label="Scroll to About"
          >
            <span aria-hidden className="relative block h-12 w-px overflow-hidden bg-hairline">
              <span className="absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-transparent via-signal to-transparent motion-safe:animate-scroll-cue motion-reduce:hidden" />
            </span>
            <span aria-hidden className="label-mono transition-colors group-hover:text-foreground">
              Scroll
            </span>
          </a>
          <p aria-hidden className="label-mono hidden text-[0.62rem] md:block">
            fig. 01 — neural lattice · illustrative
          </p>
        </Rise>
      </section>
    </GateContext.Provider>
  );
}

/**
 * Legibility scrim + a technical viewfinder around the lattice. Works the same over the live
 * 3D scene and over its static fallback, so the hero always reads as a finished composition.
 */
function HeroBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      {/* Mobile: dim the lattice evenly under the text. Desktop: fade only from the text side. */}
      <div className="absolute inset-0 bg-background/60 lg:bg-transparent lg:bg-linear-to-r lg:from-background/95 lg:via-background/55 lg:to-transparent" />
      <div className="absolute inset-x-0 top-0 h-40 bg-linear-to-b from-background/70 to-transparent" />

      {/* Measurement plane, masked to the lattice side. */}
      <div className="hairline-grid absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_42%_48%_at_76%_48%,black,transparent_72%)] max-lg:hidden" />

      {/* Viewfinder framing the lattice (desktop only). */}
      <div className="absolute bottom-[17%] right-[4%] top-[17%] hidden w-[33%] lg:block">
        <span className="absolute left-0 top-0 size-4 border-l border-t border-foreground/30" />
        <span className="absolute right-0 top-0 size-4 border-r border-t border-foreground/30" />
        <span className="absolute bottom-0 left-0 size-4 border-b border-l border-foreground/30" />
        <span className="absolute bottom-0 right-0 size-4 border-b border-r border-foreground/30" />
        <span className="absolute left-1/2 top-1/2 h-3 w-px -translate-x-1/2 -translate-y-1/2 bg-foreground/25" />
        <span className="absolute left-1/2 top-1/2 h-px w-3 -translate-x-1/2 -translate-y-1/2 bg-foreground/25" />
        <span className="label-mono absolute left-6 top-0 -translate-y-1/2 text-[0.6rem]">fig. 01</span>
        {/* Bottom-left, so it never sits under the floating KAI launcher (bottom-right). */}
        <span className="label-mono absolute bottom-0 left-6 translate-y-1/2 text-[0.6rem]">signal → system</span>
      </div>
    </div>
  );
}
