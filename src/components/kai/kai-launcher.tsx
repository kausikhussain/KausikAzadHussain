"use client";

import { useEffect, useState, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { X } from "lucide-react";
import { EASE_OUT_EXPO } from "@/components/motion/reveal";
import { KaiMark } from "./kai-mark";
import { KAI_PANEL_ID } from "./kai-panel";

const PULSE_KEY = "kai:intro-pulse";
const PULSE_DELAY_MS = 6000;

function readFlag(): boolean {
  try {
    return window.localStorage.getItem(PULSE_KEY) === "1";
  } catch {
    // Storage unavailable: treat as seen so we never nag.
    return true;
  }
}

function writeFlag() {
  try {
    window.localStorage.setItem(PULSE_KEY, "1");
  } catch {
    /* ignore */
  }
}

export interface KaiLauncherProps {
  ref?: Ref<HTMLButtonElement>;
  isOpen: boolean;
  onToggle: () => void;
}

/**
 * Floating "Ask KAI" button, bottom-right. On a first visit it gives one gentle,
 * finite attention pulse after ~6 s (skipped with reduced motion or once KAI was opened).
 */
export function KaiLauncher({ ref, isOpen, onToggle }: KaiLauncherProps) {
  const reduce = useReducedMotion();
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    if (isOpen) {
      writeFlag();
      return;
    }
    if (reduce || readFlag()) return;
    const timer = window.setTimeout(() => {
      writeFlag();
      setPulse(true);
    }, PULSE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [isOpen, reduce]);

  const iconMotion = reduce
    ? { initial: false as const, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, rotate: -45, scale: 0.6 },
        animate: { opacity: 1, rotate: 0, scale: 1 },
        exit: { opacity: 0, rotate: 45, scale: 0.6 },
      };

  return (
    <button
      ref={ref}
      type="button"
      onClick={onToggle}
      aria-label={isOpen ? "Close KAI" : "Ask KAI, Kausik's AI assistant"}
      aria-expanded={isOpen}
      aria-controls={KAI_PANEL_ID}
      aria-keyshortcuts="/ Control+K Meta+K"
      className="mat-brushed no-print group fixed right-4 bottom-4 z-[65] inline-flex h-13 min-w-13 items-center justify-center gap-2.5 rounded-full px-1.5 text-sm font-medium text-foreground shadow-[0_18px_50px_-18px_rgb(0_0_0/0.7),inset_0_1px_0_rgb(255_255_255/0.08)] transition-[border-color,transform,box-shadow] duration-500 ease-out-expo hover:border-signal/45 hover:shadow-[0_18px_50px_-18px_rgb(0_0_0/0.7),0_0_34px_-8px_color-mix(in_oklab,var(--signal)_55%,transparent)] active:scale-[0.97] sm:right-6 sm:bottom-6 md:pr-4"
    >
      {/* Signal seam along the top edge */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-5 top-0 h-px bg-linear-to-r from-transparent via-signal/70 to-transparent opacity-60 transition-opacity duration-500 group-hover:opacity-100"
      />
      <span className="relative grid size-10 place-items-center rounded-full border border-signal/30 bg-background/60 shadow-[0_0_22px_-6px_color-mix(in_oklab,var(--signal)_70%,transparent)]">
        <AnimatePresence initial={false} mode="popLayout">
          {isOpen ? (
            <motion.span key="close" {...iconMotion} transition={{ duration: 0.3, ease: EASE_OUT_EXPO }} className="grid">
              <X aria-hidden className="size-5" />
            </motion.span>
          ) : (
            <motion.span
              key="mark"
              {...iconMotion}
              transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
              className="grid text-signal transition-transform duration-500 group-hover:rotate-45"
            >
              <KaiMark className="size-[1.3rem]" />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      <span className="hidden md:inline">{isOpen ? "Close" : "Ask KAI"}</span>
      {!isOpen ? (
        <kbd
          aria-hidden
          className="hidden h-5 min-w-5 place-items-center rounded-[5px] border border-hairline px-1 font-mono text-[0.65rem] font-normal text-muted-foreground lg:grid"
        >
          /
        </kbd>
      ) : null}

      {pulse && !isOpen ? (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-full border border-signal"
          initial={{ opacity: 0.75, scale: 1 }}
          animate={{ opacity: 0, scale: 1.45 }}
          transition={{ duration: 1.6, ease: EASE_OUT_EXPO, repeat: 2, repeatDelay: 0.5 }}
          onAnimationComplete={() => setPulse(false)}
        />
      ) : null}
    </button>
  );
}
