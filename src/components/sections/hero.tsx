"use client";

import type { ReactNode, PointerEvent as ReactPointerEvent } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { ArrowDownRight, ArrowRight } from "lucide-react";
import { profile } from "@/content";
import { DURATION, EASE_OUT_EXPO, RevealText } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------------------------------
 * Derived copy. Every fact comes from `profile`; only presentation is decided here.
 * -----------------------------------------------------------------------------------------------*/

/** Word in the headline that gets the italic + signal treatment. Purely stylistic: if the headline
 *  changes and the word is gone, the headline simply renders without emphasis. */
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

/** The headline split into sentences (one per line) and words, with a running index for the stagger. */
const HEADLINE_LINES: { word: string; index: number; emphasised: boolean }[][] = (() => {
  let index = 0;
  const sentences = profile.headline.split(". ").map((s, i, all) => (i < all.length - 1 ? `${s}.` : s));
  return sentences.map((sentence) =>
    sentence.split(" ").map((word) => ({
      word,
      index: index++,
      emphasised: word.replace(/[^a-z]/gi, "").toLowerCase() === EMPHASIS,
    })),
  );
})();

/* Entrance timeline (seconds). The whole hero settles in roughly 1.6s. */
const T = {
  status: 0,
  name: 0.08,
  headline: 0.18,
  wordStagger: 0.055,
  roles: 0.55,
  intro: 0.65,
  actions: 0.78,
  chrome: 0.95,
} as const;

/* -------------------------------------------------------------------------------------------------
 * Brand icons. lucide-react v1 ships no brand marks, so these are inline (simple-icons geometry).
 * Exported so the contact section uses the exact same marks.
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
 * Motion helpers
 * -----------------------------------------------------------------------------------------------*/

/** Fade + rise on mount (the hero is always in view at load). Static with reduced motion. */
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
  if (reduce) {
    const Static = as;
    return <Static className={className}>{children}</Static>;
  }
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURATION.base, ease: EASE_OUT_EXPO, delay }}
    >
      {children}
    </Comp>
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
  return (
    <section
      id="hero"
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[100svh] flex-col overflow-hidden"
    >
      <HeroBackdrop />

      <div className="container-x relative flex flex-1 flex-col justify-center pb-16 pt-28 md:pt-32 lg:pb-20">
        <div className="max-w-2xl lg:max-w-none lg:w-[64%]">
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

          {/* One h1 for the page: the name plus the headline. The visual layer is decorative;
              screen readers get the plain sentence. */}
          <h1 id="hero-title" className="mt-9 md:mt-12">
            <span className="sr-only">
              {profile.name}. {profile.headline}
            </span>
            <span aria-hidden="true" className="block">
              <Rise
                as="span"
                delay={T.name}
                className="flex items-center gap-3 text-[0.95rem] font-medium tracking-tight text-foreground md:text-lg"
              >
                <span className="h-px w-8 bg-signal" />
                {profile.name}
              </Rise>
              <span className="display mt-5 block text-[clamp(2.9rem,6.4vw,6.75rem)] leading-[0.94] md:mt-6">
                {HEADLINE_LINES.map((line, lineIndex) => (
                  <span key={lineIndex} className={cn("block", lineIndex > 0 && "text-ink-soft")}>
                    {line.map(({ word, index, emphasised }, wordIndex) => (
                      <span key={`${word}-${index}`}>
                        <RevealText
                          text={word}
                          animateOnMount
                          delay={T.headline + index * T.wordStagger}
                          className={emphasised ? "italic text-gradient-signal pr-[0.06em]" : undefined}
                          wordClassName={emphasised ? "text-gradient-signal pr-[0.06em]" : undefined}
                        />
                        {wordIndex < line.length - 1 ? " " : null}
                      </span>
                    ))}
                  </span>
                ))}
              </span>
            </span>
          </h1>

          <Rise delay={T.roles} className="mt-8 md:mt-10">
            <p className="font-mono text-[0.78rem] tracking-[0.08em] text-ink-soft md:text-sm">
              {profile.roles.join(" / ")}
            </p>
          </Rise>

          <Rise delay={T.intro} className="mt-4">
            <p className="max-w-[34rem] text-base leading-relaxed text-muted-foreground md:text-lg">{profile.intro}</p>
          </Rise>

          <Rise delay={T.actions} className="mt-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
            <div className="flex flex-wrap items-center gap-3">
              <MagneticLink
                href="#projects"
                className="group inline-flex h-12 items-center gap-3 rounded-full bg-signal pl-6 pr-2 text-sm font-medium text-signal-ink shadow-[var(--glow)] transition-colors hover:bg-signal/90"
              >
                Explore my work
                <span className="grid size-8 place-items-center rounded-full bg-signal-ink/10 transition-transform duration-500 ease-out-expo group-hover:rotate-45">
                  <ArrowDownRight aria-hidden className="size-4" />
                </span>
              </MagneticLink>
              <MagneticLink
                href="#contact"
                className="group inline-flex h-12 items-center gap-2 rounded-full border border-foreground/20 px-6 text-sm font-medium text-foreground transition-colors hover:border-foreground/50 hover:bg-foreground/5"
              >
                Let&apos;s connect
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
