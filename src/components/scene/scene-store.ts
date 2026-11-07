"use client";

import { useSyncExternalStore } from "react";

/**
 * Tiny external store shared by the background scene and DOM components that
 * render into the same canvas (the skill constellation's drei <View>).
 * `canvasLive` is true once the shared WebGL canvas has drawn its first frame,
 * and false again if it unmounts or fails.
 */
let canvasLive = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setCanvasLive(value: boolean) {
  if (canvasLive === value) return;
  canvasLive = value;
  listeners.forEach((l) => l());
}

export function getCanvasLive() {
  return canvasLive;
}

/** React hook: is the shared canvas live (and able to host drei Views)? Always false on the server. */
export function useCanvasLive(): boolean {
  return useSyncExternalStore(subscribe, getCanvasLive, () => false);
}
