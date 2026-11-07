"use client";

import { useSyncExternalStore, type PointerEvent as ReactPointerEvent } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { ArrowUp } from "lucide-react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------------------------------
 * Copyright
 * -----------------------------------------------------------------------------------------------*/

const noopSubscribe = () => () => {};
const getYear = () => new Date().getFullYear();
// The current time cannot be read while prerendering (cacheComponents raises an error), so the
// server snapshot has no year; the client fills it in right after hydration without a mismatch.
const getServerYear = () => null;

/** "© 2026 SK Kausik Hussain". The year is read on the client only. */
export function CopyrightNotice({ name, className }: { name: string; className?: string }) {
  const year = useSyncExternalStore(noopSubscribe, getYear, getServerYear);
  return (
    <span className={className}>
      ©{year === null ? "" : ` ${year}`} {name}
    </span>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Back to top
 * -----------------------------------------------------------------------------------------------*/

/** The skip link's target (`<main id="main">` in the root layout). */
const FOCUS_TARGET_ID = "main";

/**
 * Smooth-scrolls to the top (instant with reduced motion) and moves focus to the skip-link target,
 * so keyboard and screen-reader users land where sighted users do. Leans toward a mouse cursor;
 * still for touch, pen and reduced motion.
 */
export function BackToTop({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 260, damping: 18, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 260, damping: 18, mass: 0.4 });

  const onPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (reduce || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - (rect.left + rect.width / 2)) * 0.3);
    y.set((event.clientY - (rect.top + rect.height / 2)) * 0.3);
  };
  const resetMagnet = () => {
    x.set(0);
    y.set(0);
  };

  const onClick = () => {
    window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" });

    const target = document.getElementById(FOCUS_TARGET_ID);
    if (!target) return;
    // Make <main> programmatically focusable for this hand-off only, without a focus ring around
    // the whole page; both are undone as soon as focus moves on.
    const hadTabIndex = target.hasAttribute("tabindex");
    if (!hadTabIndex) target.setAttribute("tabindex", "-1");
    const previousOutline = target.style.outline;
    target.style.outline = "none";
    target.addEventListener(
      "blur",
      () => {
        if (!hadTabIndex) target.removeAttribute("tabindex");
        target.style.outline = previousOutline;
      },
      { once: true },
    );
    // preventScroll: the smooth scroll above owns the movement.
    target.focus({ preventScroll: true });
  };

  return (
    <motion.button
      type="button"
      onClick={onClick}
      onPointerMove={onPointerMove}
      onPointerLeave={resetMagnet}
      onBlur={resetMagnet}
      style={reduce ? undefined : { x: springX, y: springY }}
      className={cn(
        "group inline-flex min-h-10 items-center gap-3 rounded-full py-1 pl-1 pr-3 text-xs text-muted-foreground transition-colors hover:text-foreground",
        className,
      )}
    >
      <span className="relative grid size-9 place-items-center overflow-hidden rounded-full border border-hairline transition-colors duration-500 ease-out-expo group-hover:border-signal/60 group-focus-visible:border-signal/60">
        {/* Two arrows: the resting one leaves upward as the next arrives from below. */}
        <ArrowUp
          aria-hidden
          className="size-3.5 transition-transform duration-500 ease-out-expo group-hover:-translate-y-[180%]"
        />
        <ArrowUp
          aria-hidden
          className="absolute size-3.5 translate-y-[180%] text-signal transition-transform duration-500 ease-out-expo group-hover:translate-y-0"
        />
      </span>
      Back to top
    </motion.button>
  );
}
