"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * Shared state for the first-visit intro.
 *
 * The intro (`IntroLoader`) and anything that choreographs around it (the hero) read the same
 * once-per-page-load decision from here, so they can never disagree about whether it plays,
 * whatever order their effects run in.
 *
 * Contract for other components:
 * - `window` receives `CustomEvent<IntroDoneDetail>("intro:done")` once per page load, when the
 *   overlay starts to uncover the page (or right after hydration when no intro plays).
 * - `useIntroGate()` is the hydration-safe way to wait for it: `false` on the server and the first
 *   client render, `true` once the page is (being) revealed, and never later than
 *   `INTRO_MAX_WAIT_MS` after mount.
 */

export const INTRO_DONE_EVENT = "intro:done";
/** sessionStorage key. e2e/visual-regression.spec.ts sets it to skip the intro. */
export const INTRO_SESSION_KEY = "intro:seen";
/** Hard ceiling for anything waiting on the intro. The intro itself lasts ≤ 1.6 s. */
export const INTRO_MAX_WAIT_MS = 1700;

export interface IntroDoneDetail {
  /** Whether an intro actually played on this page load. */
  played: boolean;
  /** The visitor skipped it (click, key, wheel or the "Skip intro" button). */
  skipped: boolean;
}

declare global {
  interface WindowEventMap {
    "intro:done": CustomEvent<IntroDoneDetail>;
  }
}

/** idle → playing → revealing (overlay wiping away) → done (overlay unmounted). */
export type IntroPhase = "idle" | "playing" | "revealing" | "done";

let decision: boolean | null = null;
let phase: IntroPhase = "idle";
let announced = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function hasSeenIntro(): boolean | null {
  try {
    return window.sessionStorage.getItem(INTRO_SESSION_KEY) === "1";
  } catch {
    // Storage blocked: we could not remember the visit, so treat it as unavailable.
    return null;
  }
}

/** Remembers the visit for this browser session. Safe when storage is blocked. */
export function markIntroSeen() {
  try {
    window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
  } catch {
    /* storage unavailable: nothing to remember with */
  }
}

/**
 * Should the intro play on this page load? Decided once (memoised) on the client.
 * Plays only when all hold: home route, no deep-link hash, visible tab, no reduced-motion
 * preference, sessionStorage available and not yet marked.
 */
export function shouldPlayIntro(): boolean {
  if (typeof window === "undefined") return false; // never memoise on the server
  if (decision !== null) return decision;
  const seen = hasSeenIntro();
  decision =
    window.location.pathname === "/" &&
    !window.location.hash &&
    document.visibilityState !== "hidden" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    seen === false;
  return decision;
}

export function getIntroPhase(): IntroPhase {
  return phase;
}

export function setIntroPhase(next: IntroPhase) {
  if (phase === next) return;
  phase = next;
  emit();
}

/** True once the page is visible: no intro, or the overlay has started (or finished) leaving. */
export function isIntroRevealed(): boolean {
  return !shouldPlayIntro() || phase === "revealing" || phase === "done";
}

/** Dispatches `intro:done` on `window` at most once per page load. */
export function announceIntroDone(detail: IntroDoneDetail) {
  if (announced || typeof window === "undefined") return;
  announced = true;
  window.dispatchEvent(new CustomEvent(INTRO_DONE_EVENT, { detail }));
}

export function subscribeIntro(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const serverFalse = () => false;

/**
 * Hydration-safe gate for entrance choreography that must wait for the intro.
 * `false` on the server and during hydration, then `true` as soon as the page is revealed,
 * capped at `INTRO_MAX_WAIT_MS` after mount so nothing can wait on a missing loader.
 */
export function useIntroGate(): boolean {
  const revealed = useSyncExternalStore(subscribeIntro, isIntroRevealed, serverFalse);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (revealed) return;
    const timer = window.setTimeout(() => setTimedOut(true), INTRO_MAX_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, [revealed]);

  return revealed || timedOut;
}

/** Test-only: forget the memoised decision and phase (module state lives per page load). */
export function resetIntroState() {
  decision = null;
  phase = "idle";
  announced = false;
  emit();
}
