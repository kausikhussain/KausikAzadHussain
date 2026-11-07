"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence } from "motion/react";
import { useKai } from "./kai-context";
import { KaiLauncher } from "./kai-launcher";
import { KAI_INPUT_ID, KAI_PANEL_ID, KaiPanel } from "./kai-panel";
import { useMediaQuery } from "./use-media-query";

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

/**
 * KAI's global chrome: the floating launcher, the chat panel and the keyboard shortcut
 * ("/" or Ctrl/Cmd + K, ignored while typing in a field). Rendered once in the root layout.
 */
export function KaiRoot() {
  const { isOpen, open, close, toggle } = useKai();
  const desktop = useMediaQuery("(min-width: 640px)");
  const launcherRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(isOpen);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;
      const slash = e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey;
      const commandK = e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey;
      if ((!slash && !commandK) || isEditable(e.target)) return;
      e.preventDefault();
      open();
      // If the panel was already open, bring focus back to its input.
      window.requestAnimationFrame(() => document.getElementById(KAI_INPUT_ID)?.focus({ preventScroll: true }));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Closing returns focus to the launcher (when focus was inside the panel or got dropped).
  useEffect(() => {
    if (wasOpen.current && !isOpen) {
      const active = document.activeElement;
      const panel = document.getElementById(KAI_PANEL_ID);
      if (!active || active === document.body || panel?.contains(active)) {
        launcherRef.current?.focus({ preventScroll: true });
      }
    }
    wasOpen.current = isOpen;
  }, [isOpen]);

  return (
    <>
      <KaiLauncher ref={launcherRef} isOpen={isOpen} onToggle={toggle} />
      <AnimatePresence>{isOpen ? <KaiPanel key="kai-panel" desktop={desktop} onClose={close} /> : null}</AnimatePresence>
    </>
  );
}
