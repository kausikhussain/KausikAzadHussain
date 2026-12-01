"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { gsap } from "@/components/motion/smooth-scroll";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";

/**
 * Technical keyword band: two counter-running marquees (interests in giant grotesk, skills in mono).
 * - Screen readers get one plain list; the moving copies are aria-hidden.
 * - Pausable (button + hover), paused offscreen, static under reduced motion (WCAG 2.2.2).
 */
type Tween = ReturnType<typeof gsap.to>;

function syncTweens(state: { user: boolean; hover: boolean; offscreen: boolean }, tweens: Tween[]) {
  const stop = state.user || state.hover || state.offscreen;
  tweens.forEach((t) => (stop ? t.pause() : t.resume()));
}

export function KeywordBand({ primary, secondary }: { primary: string[]; secondary: string[] }) {
  const reduce = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const rowA = useRef<HTMLDivElement>(null);
  const rowB = useRef<HTMLDivElement>(null);
  const tweens = useRef<Tween[]>([]);
  const state = useRef({ user: false, hover: false, offscreen: true });
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    const a = rowA.current;
    const b = rowB.current;
    if (reduce || !root || !a || !b) return;
    tweens.current = [
      gsap.fromTo(a, { xPercent: 0 }, { xPercent: -50, duration: 55, ease: "none", repeat: -1, paused: true }),
      gsap.fromTo(b, { xPercent: -50 }, { xPercent: 0, duration: 42, ease: "none", repeat: -1, paused: true }),
    ];
    const io = new IntersectionObserver(([entry]) => {
      state.current.offscreen = !entry.isIntersecting;
      syncTweens(state.current, tweens.current);
    });
    io.observe(root);
    return () => {
      io.disconnect();
      tweens.current.forEach((t) => t.kill());
      tweens.current = [];
      gsap.set([a, b], { clearProps: "transform" });
    };
  }, [reduce]);

  const togglePause = () => {
    state.current.user = !state.current.user;
    setPaused(state.current.user);
    syncTweens(state.current, tweens.current);
  };

  // Two copies per row make the -50% loop seamless.
  const copies = [0, 1];

  return (
    <div
      ref={rootRef}
      className="relative"
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse") return;
        state.current.hover = true;
        syncTweens(state.current, tweens.current);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "mouse") return;
        state.current.hover = false;
        syncTweens(state.current, tweens.current);
      }}
    >
      <ul className="sr-only">
        {[...primary, ...secondary].map((word) => (
          <li key={word}>{word}</li>
        ))}
      </ul>

      <div aria-hidden className="mat-brushed relative -rotate-[1.6deg] overflow-hidden border-x-0 py-5 md:py-7">
        <div ref={rowA} className="flex w-max items-center will-change-transform">
          {copies.map((c) => (
            <div key={c} className="flex items-center">
              {primary.map((word, i) => (
                <Fragment key={`${c}-${word}`}>
                  <span
                    className={cn(
                      "display-grotesk whitespace-nowrap px-6 text-[clamp(2.2rem,5.4vw,5.6rem)] leading-none md:px-10",
                      i % 2 === 1 ? "text-outline" : "text-foreground",
                    )}
                  >
                    {word}
                  </span>
                  <svg viewBox="0 0 20 20" className="size-5 shrink-0 text-signal md:size-7">
                    <path d="M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8 Z" fill="currentColor" />
                  </svg>
                </Fragment>
              ))}
            </div>
          ))}
        </div>
        <div className="mt-4 border-t border-hairline pt-3 md:mt-5">
          <div ref={rowB} className="flex w-max items-center will-change-transform">
            {copies.map((c) => (
              <div key={c} className="flex items-center">
                {secondary.map((word) => (
                  <span
                    key={`${c}-${word}`}
                    className="flex items-center gap-4 whitespace-nowrap pr-4 font-mono text-[0.72rem] uppercase tracking-[0.22em] text-muted-foreground"
                  >
                    {word}
                    <span className="h-px w-6 bg-signal/50" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {reduce ? null : (
        <button
          type="button"
          onClick={togglePause}
          aria-pressed={paused}
          aria-label={paused ? "Play keyword band" : "Pause keyword band"}
          className="glass absolute -bottom-6 right-4 z-10 inline-flex h-10 items-center gap-2 rounded-full px-4 font-mono text-[0.62rem] uppercase tracking-[0.18em] text-foreground sm:right-8"
        >
          {paused ? <Play aria-hidden className="size-3.5" /> : <Pause aria-hidden className="size-3.5" />}
          {paused ? "Play" : "Pause"}
        </button>
      )}
    </div>
  );
}
