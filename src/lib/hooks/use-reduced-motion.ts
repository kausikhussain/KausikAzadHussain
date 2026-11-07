"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

const getSnapshot = () => window.matchMedia(QUERY).matches;
// The server cannot know the preference, so it always renders the animated tree.
const getServerSnapshot = () => false;

/**
 * Hydration-safe replacement for motion's `useReducedMotion`.
 *
 * motion's hook reads the media query synchronously on the client's first
 * render, so components that branch on it render a different tree than the
 * server did → React hydration error #418 and a full client re-render for
 * every reduced-motion visitor. `useSyncExternalStore` hydrates with the
 * server snapshot (false) and then re-renders with the real value, so markup
 * always matches. Live preference changes are still tracked.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
