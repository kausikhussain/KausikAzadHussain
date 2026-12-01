"use client";

import { useSyncExternalStore, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { ArrowUp } from "lucide-react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { useSmoothScroll } from "@/components/motion/smooth-scroll";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------------------------------
 * Magnetic
 * -----------------------------------------------------------------------------------------------*/

const SPRING = { stiffness: 260, damping: 18, mass: 0.4 };

/** Pointer-follow offset for a magnetic element; inert for touch, pen and reduced motion. */
function useMagnet(strength: number) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, SPRING);
  const springY = useSpring(y, SPRING);

  const onPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (reduce || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - (rect.left + rect.width / 2)) * strength);
    y.set((event.clientY - (rect.top + rect.height / 2)) * strength);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };
  return { reduce, style: reduce ? undefined : { x: springX, y: springY }, onPointerMove, reset };
}

/**
 * Wraps anything in a gentle magnetic pull toward a mouse cursor. Purely visual: it only
 * translates its wrapper, so the wrapped control keeps its own semantics and focus ring.
 */
export function Magnetic({
  children,
  className,
  strength = 0.2,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  strength?: number;
  as?: "div" | "li" | "span";
}) {
  const magnet = useMagnet(strength);
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      style={magnet.style}
      onPointerMove={magnet.onPointerMove}
      onPointerLeave={magnet.reset}
      onBlur={magnet.reset}
    >
      {children}
    </Comp>
  );
}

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
 * Scrolls to the top through the shared scroll engine (instant with reduced motion) and moves
 * focus to the skip-link target, so keyboard and screen-reader users land where sighted users do.
 * Leans toward a mouse cursor; still for touch, pen and reduced motion.
 */
export function BackToTop({ className }: { className?: string }) {
  const magnet = useMagnet(0.3);
  const { scrollTo } = useSmoothScroll();

  const onClick = () => {
    scrollTo(0, { immediate: magnet.reduce });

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
      onPointerMove={magnet.onPointerMove}
      onPointerLeave={magnet.reset}
      onBlur={magnet.reset}
      style={magnet.style}
      className={cn(
        "group inline-flex min-h-11 items-center gap-3 rounded-full py-1 pl-1 pr-4 font-mono text-[0.68rem] uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:text-foreground",
        className,
      )}
    >
      <span className="relative grid size-11 place-items-center overflow-hidden rounded-full border border-hairline bg-background/40 transition-colors duration-500 ease-out-expo group-hover:border-signal/60 group-focus-visible:border-signal/60">
        {/* Two arrows: the resting one leaves upward as the next arrives from below. */}
        <ArrowUp
          aria-hidden
          className="size-4 transition-transform duration-500 ease-out-expo group-hover:-translate-y-[180%]"
        />
        <ArrowUp
          aria-hidden
          className="absolute size-4 translate-y-[180%] text-signal transition-transform duration-500 ease-out-expo group-hover:translate-y-0"
        />
      </span>
      Back to top
    </motion.button>
  );
}
